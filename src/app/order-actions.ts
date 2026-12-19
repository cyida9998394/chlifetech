"use server";

import { isValidObjectId } from "mongoose";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { orderEmailDataOf, sendOrderConfirmationEmail } from "@/lib/order-email";
import { shopClosedMessage } from "@/lib/shop-status";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getCartLines } from "@/lib/cart";
import { getShippingSettings } from "@/lib/shipping";
import { newOrderNo, reserveStock, restoreStock, stockLineOf } from "@/lib/orders";
import { CartItemModel } from "@/models/cart-item";
import { OrderModel } from "@/models/order";
import { UserModel } from "@/models/user";
import { STOREFRONT_CVS_BRAND } from "@/lib/delivery";
import { ecpayDisabledReason } from "@/lib/ecpay/config";
import {
  CREDIT_PAY_HOURS,
  MAX_ORDER_NOTE,
  PAYMENT_METHODS,
  MAX_STORE,
  findPaymentMethod,
  isValidCvsReceiverName,
  isValidLast5,
  normalizeMobile,
  shippingFee,
} from "@/lib/order-options";

export type OrderResult = { ok: boolean; message: string; orderNo?: string };

export type CheckoutInput = {
  recipientName: string;
  phone: string;
  // 綠界電子地圖選的 7-11 門市
  storeId: string;
  storeName: string;
  storeAddress: string;
  storeOutSide: boolean;
  note: string;
  // credit 信用卡、atm ATM 轉帳、cvs_code 超商代碼（都透過綠界）
  paymentMethod: string;
  // 勾選時把這次的收件資料存成會員的預設收件資料
  saveAsDefault?: boolean;
};

// 結帳：檢查購物車、扣庫存、建立訂單（待付款）、清空購物車；之後畫面會帶會員到綠界付款
export async function placeOrder(input: CheckoutInput): Promise<OrderResult> {
  const me = await getCurrentUser();
  if (!me) return { ok: false, message: "請先登入會員。" };
  if (me.role === "admin") return { ok: false, message: "管理者帳號不能下單。" };
  const closed = await shopClosedMessage();
  if (closed) return { ok: false, message: closed };
  const disabled = ecpayDisabledReason();
  if (disabled) return { ok: false, message: disabled };

  const recipientName = String(input.recipientName ?? "").trim();
  const phone = normalizeMobile(String(input.phone ?? "").trim());
  const storeId = String(input.storeId ?? "").trim();
  const storeName = String(input.storeName ?? "").trim().slice(0, MAX_STORE);
  const storeAddress = String(input.storeAddress ?? "").trim().slice(0, 80);
  const note = String(input.note ?? "").trim();
  const payment = findPaymentMethod(input.paymentMethod);

  if (!payment) return { ok: false, message: "請選擇付款方式。" };
  if (!isValidCvsReceiverName(recipientName)) {
    return { ok: false, message: "收件人姓名請填真實姓名：中文 2～5 個字，或英文 4～10 個字母（7-11 取貨要核對身分）。" };
  }
  if (!phone) return { ok: false, message: "請輸入手機號碼（09 開頭 10 碼），商品到店時 7-11 會傳簡訊通知。" };
  if (!/^\d{5,7}$/.test(storeId) || !storeName) return { ok: false, message: "請選擇取貨的 7-11 門市。" };
  if (note.length > MAX_ORDER_NOTE) return { ok: false, message: `備註最多 ${MAX_ORDER_NOTE} 個字。` };

  // 用最新的價格和庫存再檢查一次購物車
  const lines = await getCartLines(me.id);
  if (lines.length === 0) return { ok: false, message: "購物車是空的。" };
  const problem = lines.find((l) => l.available < l.quantity);
  if (problem) {
    return {
      ok: false,
      message: problem.available > 0 ? `「${problem.name}」庫存只剩 ${problem.available} 件，請調整數量。` : `「${problem.name}」目前無法購買，請先從購物車移除。`,
    };
  }

  const reserved = await reserveStock(lines);
  if (!reserved.ok) {
    const name = lines.find((l) => l.productId === String(reserved.failed.productId))?.name ?? "有商品";
    return { ok: false, message: `「${name}」剛剛被買走了，庫存不夠，請回購物車調整。` };
  }

  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const fee = shippingFee(await getShippingSettings(), "cvs", subtotal);
  try {
    await connectDB();
    const order = await OrderModel.create({
      orderNo: await newOrderNo(),
      userId: me.id,
      email: me.email,
      items: lines.map((l) => ({
        productId: l.productId,
        productNo: l.productNo,
        name: l.name,
        variantName: l.variantName,
        colorName: l.colorName,
        customColor: l.customColor,
        options: l.options,
        optionsSurcharge: l.optionsSurcharge,
        imageUrl: l.imageUrl,
        price: l.price,
        quantity: l.quantity,
      })),
      subtotal,
      shippingFee: fee,
      total: subtotal + fee,
      paymentMethod: payment.value,
      paymentStatus: "unpaid",
      // 還沒付款（或還沒取號）的話，這個時間後自動取消；ATM／超商代碼取號後會改成繳費期限
      payExpireAt: new Date(Date.now() + CREDIT_PAY_HOURS * 60 * 60 * 1000),
      ecpay: { tradeNos: [] },
      delivery: {
        method: "cvs",
        recipientName,
        phone,
        address: "",
        cvsBrand: STOREFRONT_CVS_BRAND,
        cvsStore: storeName,
        cvsStoreId: storeId,
        cvsAddress: storeAddress,
        cvsOutSide: Boolean(input.storeOutSide),
        preferredDate: "",
        preferredTime: "",
      },
      note,
      status: "pending",
      statusHistory: [{ status: "pending", by: me.nickname }],
    });
    await CartItemModel.deleteMany({ userId: me.id });
    const update: Record<string, string> = { deliveryMethod: "cvs" };
    if (input.saveAsDefault) {
      update["shippingInfo.recipientName"] = recipientName;
      update["shippingInfo.phone"] = phone;
      update["shippingInfo.cvsBrand"] = STOREFRONT_CVS_BRAND;
      update["shippingInfo.cvsStore"] = storeName;
      update["shippingInfo.cvsStoreId"] = storeId;
      update["shippingInfo.cvsAddress"] = storeAddress;
    }
    await UserModel.updateOne({ _id: me.id }, { $set: update });

    revalidatePath("/account", "layout");
    revalidatePath("/admin", "layout");
    // 訂單成立通知信：回應送出後才寄，不會拖慢下單；寄信失敗也不影響訂單
    after(async () => {
      try {
        await sendOrderConfirmationEmail(orderEmailDataOf(order.toObject()));
      } catch (error) {
        console.error(`訂單 ${order.orderNo} 的成立通知信寄送失敗：`, error);
      }
    });
    return { ok: true, message: "訂單已成立，前往付款。", orderNo: order.orderNo };
  } catch (error) {
    // 建立訂單失敗時把庫存補回去
    await restoreStock(lines);
    console.error("建立訂單失敗：", error);
    return { ok: false, message: "建立訂單失敗，請稍後再試。" };
  }
}

// 會員取消自己還沒出貨的訂單，庫存補回去
export async function cancelMyOrder(orderId: string): Promise<OrderResult> {
  const me = await getCurrentUser();
  if (!me) return { ok: false, message: "請先登入會員。" };
  if (!isValidObjectId(orderId)) return { ok: false, message: "找不到這筆訂單。" };

  await connectDB();
  // 只有「待出貨」可以取消；用條件更新避免和管理者同時改狀態
  const order = await OrderModel.findOneAndUpdate(
    {
      _id: orderId,
      userId: me.id,
      status: "pending",
      // 已經線上付款的訂單要退款，不能自己取消
      $or: [{ paymentStatus: { $ne: "paid" } }, { paymentMethod: { $nin: PAYMENT_METHODS.map((p) => p.value) } }],
    },
    {
      $set: { status: "cancelled" },
      $unset: { payExpireAt: 1 },
      $push: { statusHistory: { status: "cancelled", by: me.nickname } },
    },
  );
  if (!order) return { ok: false, message: "這筆訂單已經出貨、取消或已經付款，不能自己取消；已付款的訂單請聯絡我們辦理退款。" };
  await restoreStock(order.items.map(stockLineOf));

  revalidatePath("/account", "layout");
  revalidatePath("/admin", "layout");
  return { ok: true, message: "已取消訂單。" };
}

// 會員回報轉帳帳號末五碼，方便管理者對帳；確認收款還是由管理者在後台操作
export async function reportTransfer(orderId: string, last5: string): Promise<OrderResult> {
  const me = await getCurrentUser();
  if (!me) return { ok: false, message: "請先登入會員。" };
  if (!isValidObjectId(orderId)) return { ok: false, message: "找不到這筆訂單。" };
  const digits = String(last5 ?? "").trim();
  if (!isValidLast5(digits)) return { ok: false, message: "請輸入轉帳帳號的末五碼（5 個數字）。" };

  await connectDB();
  const order = await OrderModel.findOneAndUpdate(
    { _id: orderId, userId: me.id, paymentMethod: "transfer", paymentStatus: { $ne: "paid" }, status: { $ne: "cancelled" } },
    { $set: { transferLast5: digits } },
  );
  if (!order) return { ok: false, message: "這筆訂單不需要回報轉帳，或已經確認收款了。" };
  revalidatePath("/account/orders");
  revalidatePath("/admin", "layout");
  return { ok: true, message: "已收到您的轉帳資料，我們確認款項後會盡快出貨。" };
}
