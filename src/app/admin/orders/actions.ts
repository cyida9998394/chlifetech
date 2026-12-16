"use server";

import { isValidObjectId } from "mongoose";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { OrderModel } from "@/models/order";
import { SettingModel } from "@/models/setting";
import { restoreStock, stockLineOf } from "@/lib/orders";
import { createShipment } from "@/lib/ecpay/logistics";
import { orderEmailDataOf, sendOrderConfirmationEmail } from "@/lib/order-email";
import { MAX_PRICE } from "@/lib/product-options";
import { PAYMENT_METHODS, MAX_TRACKING, ORDER_STATUSES, orderStatusLabel } from "@/lib/order-options";
import { OrderCancelConfirmationModel } from "@/models/order-cancel-confirmation";
import {
  MAX_ATTEMPTS,
  RESEND_COOLDOWN_SECONDS,
  codeExpiry,
  codeMatches,
  generateCode,
  hashCode,
  sendCancelOrderEmail,
} from "@/lib/verification";

export type AdminOrderResult = { ok: boolean; message: string };

function revalidateOrders() {
  revalidatePath("/admin", "layout");
  revalidatePath("/account/orders");
}

// 改訂單狀態和物流單號；改成「已取消」時把庫存補回去，已取消的訂單不能再改
export async function updateOrder(orderId: string, status: string, trackingNo: string): Promise<AdminOrderResult> {
  const admin = await requireAdmin();
  if (!isValidObjectId(orderId)) return { ok: false, message: "找不到這筆訂單。" };
  const next = ORDER_STATUSES.find((s) => s.value === status)?.value;
  if (!next) return { ok: false, message: "請選擇訂單狀態。" };
  // 取消訂單一定要經過驗證碼（cancelOrder），這裡不能直接改成已取消
  if (next === "cancelled") return { ok: false, message: "取消訂單需要輸入驗證碼。" };
  const tracking = String(trackingNo ?? "").trim();
  if (tracking.length > MAX_TRACKING) return { ok: false, message: `物流單號最多 ${MAX_TRACKING} 個字。` };

  await connectDB();
  const order = await OrderModel.findById(orderId);
  if (!order) return { ok: false, message: "找不到這筆訂單。" };
  if (order.status === "cancelled") return { ok: false, message: "已取消的訂單不能再修改（庫存已經補回去了）。" };

  const statusChanged = order.status !== next;
  if (statusChanged) {
    // 用條件更新，避免和會員同時取消時重複補庫存
    const updated = await OrderModel.findOneAndUpdate(
      { _id: orderId, status: order.status },
      { $set: { status: next, trackingNo: tracking }, $push: { statusHistory: { status: next, by: admin.nickname } } },
    );
    if (!updated) return { ok: false, message: "訂單狀態剛剛被改過了，請重新整理頁面。" };
  } else {
    order.trackingNo = tracking;
    await order.save();
  }

  revalidateOrders();
  return { ok: true, message: statusChanged ? `已改成「${orderStatusLabel(next)}」。` : "已儲存。" };
}

// 取消訂單第一步：把驗證碼寄到管理者自己的信箱
export async function requestCancelOrderCode(orderId: string): Promise<AdminOrderResult> {
  const admin = await requireAdmin();
  if (!isValidObjectId(orderId)) return { ok: false, message: "找不到這筆訂單。" };
  await connectDB();
  const order = await OrderModel.findById(orderId, { orderNo: 1, status: 1 }).lean();
  if (!order) return { ok: false, message: "找不到這筆訂單。" };
  if (order.status === "cancelled") return { ok: false, message: "這筆訂單已經取消了。" };

  const existing = await OrderCancelConfirmationModel.findOne({ adminId: admin.id });
  if (existing) {
    const waitSeconds = Math.ceil(RESEND_COOLDOWN_SECONDS - (Date.now() - existing.lastSentAt.getTime()) / 1000);
    // 同一張訂單在冷卻時間內不重寄，沿用剛寄出的驗證碼
    if (waitSeconds > 0 && existing.orderId === orderId) {
      return { ok: true, message: `驗證碼剛寄出，${waitSeconds} 秒後才能重新寄送。` };
    }
  }

  const code = generateCode();
  await OrderCancelConfirmationModel.findOneAndUpdate(
    { adminId: admin.id },
    { adminId: admin.id, orderId, codeHash: hashCode(code), attempts: 0, lastSentAt: new Date(), expiresAt: codeExpiry() },
    { upsert: true },
  );
  await sendCancelOrderEmail(admin.email, code, order.orderNo);
  return { ok: true, message: `驗證碼已寄到 ${admin.email}。` };
}

// 取消訂單第二步：驗證碼正確才取消，扣過庫存的訂單把庫存補回去
export async function cancelOrder(orderId: string, code: string): Promise<AdminOrderResult> {
  const admin = await requireAdmin();
  if (!isValidObjectId(orderId)) return { ok: false, message: "找不到這筆訂單。" };
  const digits = String(code ?? "").trim();
  if (!/^\d{6}$/.test(digits)) return { ok: false, message: "請輸入 6 位數驗證碼。" };

  await connectDB();
  const confirmation = await OrderCancelConfirmationModel.findOne({ adminId: admin.id, orderId });
  if (!confirmation || confirmation.expiresAt.getTime() < Date.now()) {
    return { ok: false, message: "驗證碼已過期，請重新寄送。" };
  }
  if (confirmation.attempts >= MAX_ATTEMPTS) return { ok: false, message: "錯誤次數過多，請重新寄送驗證碼。" };
  if (!codeMatches(digits, confirmation.codeHash)) {
    confirmation.attempts += 1;
    await confirmation.save();
    const left = MAX_ATTEMPTS - confirmation.attempts;
    return { ok: false, message: left > 0 ? `驗證碼錯誤，還可以再試 ${left} 次。` : "錯誤次數過多，請重新寄送驗證碼。" };
  }
  await confirmation.deleteOne();

  // 用條件更新，避免和會員同時取消時重複補庫存
  const order = await OrderModel.findOneAndUpdate(
    { _id: orderId, status: { $ne: "cancelled" } },
    { $set: { status: "cancelled" }, $push: { statusHistory: { status: "cancelled", by: admin.nickname } } },
  );
  if (!order) return { ok: false, message: "這筆訂單已經取消了。" };
  const restored = order.stockDeducted !== false;
  if (restored) await restoreStock(order.items.map(stockLineOf));

  revalidateOrders();
  return { ok: true, message: restored ? "已取消訂單，庫存已補回。" : "已取消訂單（這筆沒有扣庫存，所以不用補回）。" };
}

// 管理者確認收到款項（或取消確認）
export async function setPaymentStatus(orderId: string, paid: boolean): Promise<AdminOrderResult> {
  await requireAdmin();
  if (!isValidObjectId(orderId)) return { ok: false, message: "找不到這筆訂單。" };
  await connectDB();
  const order = await OrderModel.findOneAndUpdate(
    // 綠界付款的訂單由綠界通知自動更新，不能手動改
    { _id: orderId, status: { $ne: "cancelled" }, paymentMethod: { $nin: PAYMENT_METHODS.map((p) => p.value) } },
    paid ? { $set: { paymentStatus: "paid", paidAt: new Date() } } : { $set: { paymentStatus: "unpaid" }, $unset: { paidAt: 1 } },
  );
  if (!order) return { ok: false, message: "找不到這筆訂單、訂單已取消，或是綠界線上付款的訂單（付款狀態由綠界自動更新）。" };
  revalidateOrders();
  return { ok: true, message: paid ? "已確認收款。" : "已改回待付款。" };
}

// 重寄訂單成立通知信給會員（例如會員說沒收到信）
export async function resendOrderEmail(orderId: string): Promise<AdminOrderResult> {
  await requireAdmin();
  if (!isValidObjectId(orderId)) return { ok: false, message: "找不到這筆訂單。" };
  await connectDB();
  const order = await OrderModel.findById(orderId).lean();
  if (!order) return { ok: false, message: "找不到這筆訂單。" };
  if (!order.email) return { ok: false, message: "這筆訂單沒有 Email，無法寄通知信。" };
  try {
    await sendOrderConfirmationEmail(orderEmailDataOf(order));
  } catch (error) {
    console.error(`重寄訂單 ${order.orderNo} 通知信失敗：`, error);
    return { ok: false, message: "寄信失敗，請稍後再試。" };
  }
  return { ok: true, message: `已重寄通知信到 ${order.email}。` };
}

// 運費設定：宅配、超商的運費，和滿額免運門檻（0 = 沒有免運）
export async function saveShippingSettings(input: { home: number; cvs: number; freeOver: number }): Promise<AdminOrderResult> {
  const admin = await requireAdmin();
  const values = [input.home, input.cvs, input.freeOver].map((v) => Number(v));
  if (values.some((v) => !Number.isInteger(v) || v < 0 || v > MAX_PRICE)) {
    return { ok: false, message: "運費和免運門檻要是 0 以上的整數。" };
  }
  const [home, cvs, freeOver] = values;
  await connectDB();
  await SettingModel.updateOne(
    { key: "shipping" },
    { $set: { value: { home, cvs, freeOver }, updatedBy: admin.nickname } },
    { upsert: true },
  );
  revalidatePath("/admin/orders");
  revalidatePath("/account", "layout");
  return { ok: true, message: "已儲存運費設定。" };
}

// 建立 7-11 交貨便寄件單（綠界 C2C）
export async function createShipmentAction(orderId: string): Promise<AdminOrderResult> {
  await requireAdmin();
  if (!isValidObjectId(orderId)) return { ok: false, message: "找不到這筆訂單。" };
  const res = await createShipment(orderId);
  if (res.ok) revalidateOrders();
  return res;
}
