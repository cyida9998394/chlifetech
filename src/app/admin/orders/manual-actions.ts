"use server";

import { isValidObjectId } from "mongoose";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { PICKUP_DELIVERY } from "@/lib/delivery";
import { getSiteInfo } from "@/lib/site-info";
import { newOrderNo, reserveStock, restoreStock } from "@/lib/orders";
import { orderEmailDataOf, sendOrderConfirmationEmail } from "@/lib/order-email";
import { MAX_ITEM_NOTE, MAX_ORDER_NOTE, MAX_RECIPIENT_NAME, isValidPhone } from "@/lib/order-options";
import { MAX_PRICE } from "@/lib/product-options";
import { taipeiDate, taipeiDayStart } from "@/lib/order-report";
import { OrderModel } from "@/models/order";
import { ProductModel } from "@/models/product";
import { customPartsOf } from "@/lib/cart";
import { normalizeSelections, selectionsLabel } from "@/lib/custom-colors";

export type ManualOrderInput = {
  customerName: string;
  phone: string;
  // 選填；有填而且勾「寄通知信」才會寄
  email: string;
  // 選填
  lineId: string;
  // 下單日期 YYYY-MM-DD（台灣時間），可以補登過去的日期；空白 = 今天
  orderDate: string;
  // note：這項商品的客製化備註（選填）
  // colors：客製商品的配色（部位 → 顏色名稱，沒選 = 原色）
  items: {
    productId: string;
    variantName: string;
    // 款式底下的顏色（款式有分顏色時必填）
    colorName?: string;
    quantity: number;
    price: number;
    note: string;
    colors?: Record<string, string>;
  }[];
  // store = 到店付款、transfer = 銀行轉帳
  paymentMethod: string;
  // 已經收到錢了（例如當面付現）
  paid: boolean;
  // 要不要扣庫存（例如商品是另外準備的就不扣）
  deductStock: boolean;
  sendEmail: boolean;
  note: string;
};

export type ManualOrderResult = { ok: boolean; message: string; orderNo?: string };

const MAX_ITEMS = 30;
const MAX_QUANTITY = 999;
const MAX_EMAIL = 254;
const MAX_LINE_ID = 50;
const MAX_BACKDATE_DAYS = 365;
const DAY_MS = 24 * 60 * 60 * 1000;

// 下單日期：今天就用現在的時間；過去的日期用那天中午 12:00（台灣時間），讓訂單編號和報表都算在那一天
function orderTimeOf(value: string): Date | null {
  const today = taipeiDate(new Date());
  if (!value || value === today) return new Date();
  const start = taipeiDayStart(value);
  if (!start) return null;
  if (value > today) return null;
  if (Date.now() - start.getTime() > MAX_BACKDATE_DAYS * DAY_MS) return null;
  return new Date(start.getTime() + 12 * 60 * 60 * 1000);
}

// 後台建立人工訂單（親友訂購、門市自取）：不需要會員帳號，運費 0，可以調整單價
export async function createManualOrder(input: ManualOrderInput): Promise<ManualOrderResult> {
  const admin = await requireAdmin();

  const customerName = String(input.customerName ?? "").trim();
  const phone = String(input.phone ?? "").trim();
  const email = String(input.email ?? "").trim().toLowerCase();
  const note = String(input.note ?? "").trim();
  // LINE ID 前面常會多打 @，去掉比較好搜尋
  const lineId = String(input.lineId ?? "").trim().replace(/^@/, "");
  const paymentMethod = input.paymentMethod === "transfer" ? "transfer" : "store";

  if (!customerName || customerName.length > MAX_RECIPIENT_NAME) return { ok: false, message: "請輸入訂購人姓名。" };
  if (!isValidPhone(phone)) return { ok: false, message: "請輸入正確的聯絡電話，例如 0912-345-678。" };
  if (email && (email.length > MAX_EMAIL || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return { ok: false, message: "Email 格式不正確。" };
  }
  if (lineId.length > MAX_LINE_ID || /\s/.test(lineId)) {
    return { ok: false, message: `LINE ID 不能有空白，最多 ${MAX_LINE_ID} 個字。` };
  }
  const orderTime = orderTimeOf(String(input.orderDate ?? "").trim());
  if (!orderTime) return { ok: false, message: `下單日期不能是未來的日期，也不能早於 ${MAX_BACKDATE_DAYS} 天前。` };
  if (input.sendEmail && !email) return { ok: false, message: "要寄通知信的話，請填 Email。" };
  if (note.length > MAX_ORDER_NOTE) return { ok: false, message: `備註最多 ${MAX_ORDER_NOTE} 個字。` };

  const rawItems = Array.isArray(input.items) ? input.items : [];
  if (rawItems.length === 0) return { ok: false, message: "請至少加入一項商品。" };
  if (rawItems.length > MAX_ITEMS) return { ok: false, message: `一張訂單最多 ${MAX_ITEMS} 項商品。` };

  await connectDB();
  const items = [];
  for (const raw of rawItems) {
    const quantity = Number(raw?.quantity);
    const price = Number(raw?.price);
    const itemNote = String(raw?.note ?? "").replace(/\r\n/g, "\n").trim();
    if (!isValidObjectId(raw?.productId)) return { ok: false, message: "請選擇商品。" };
    const product = await ProductModel.findById(raw.productId).lean();
    if (!product) return { ok: false, message: "有商品找不到，可能已被刪除，請重新整理頁面。" };
    const variants = product.variants ?? [];
    const variantName = String(raw?.variantName ?? "");
    const variant = variants.find((v) => v.name === variantName);
    if (variants.length > 0 && !variant) return { ok: false, message: `請選擇「${product.name}」的款式或顏色。` };
    const subColors = variant?.colors ?? [];
    const colorName = subColors.length > 0 ? String(raw?.colorName ?? "") : "";
    if (subColors.length > 0 && !subColors.some((c) => c.name === colorName)) {
      return { ok: false, message: `請選擇「${product.name}」${variantName}的顏色。` };
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      return { ok: false, message: `「${product.name}」的數量要是 1～${MAX_QUANTITY} 的整數。` };
    }
    if (!Number.isInteger(price) || price < 0 || price > MAX_PRICE) {
      return { ok: false, message: `「${product.name}」的單價要是 0 以上的整數。` };
    }
    if (itemNote.length > MAX_ITEM_NOTE) return { ok: false, message: `「${product.name}」的客製化備註最多 ${MAX_ITEM_NOTE} 個字。` };
    // 客製配色：照這個款式的換色部位檢查（後台下單不受「開放客製款下單」限制）
    const parts = customPartsOf(product, variantName);
    const colors = Object.fromEntries(Object.entries(raw?.colors ?? {}).filter(([, c]) => c));
    const { selections, error: colorError } = normalizeSelections(parts, parts.length > 0 ? colors : {});
    if (colorError) return { ok: false, message: `「${product.name}」：${colorError}` };
    items.push({
      productId: product._id,
      productNo: product.productNo ?? "",
      name: product.name,
      variantName: variants.length > 0 ? variantName : "",
      colorName,
      customColor: "",
      imageUrl: subColors.find((c) => c.name === colorName)?.imageUrl || variant?.imageUrl || product.imageUrl || "",
      price,
      quantity,
      note: itemNote,
      options: selectionsLabel(selections),
      // 有開客製配色的商品（例如墨水屏鑰匙圈）在人工訂單都是客製品，接單製作、不扣庫存
      madeToOrder: Boolean(product.colorCustom?.enabled),
    });
  }

  const deductStock = input.deductStock !== false;
  if (deductStock) {
    const reserved = await reserveStock(items.map((i) => ({ ...i, productId: i.productId.toString() })));
    if (!reserved.ok) {
      const name = items.find((i) => i.productId.toString() === String(reserved.failed.productId))?.name ?? "有商品";
      return { ok: false, message: `「${name}」庫存不夠。可以減少數量，或取消勾選「扣庫存」。` };
    }
  }

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  try {
    const order = await OrderModel.create({
      // 訂單編號和建立時間都用選的下單日期
      orderNo: await newOrderNo(orderTime),
      createdAt: orderTime,
      source: "manual",
      email,
      lineId,
      items,
      subtotal,
      shippingFee: 0,
      total: subtotal,
      paymentMethod,
      paymentStatus: input.paid ? "paid" : "unpaid",
      ...(input.paid ? { paidAt: new Date() } : {}),
      stockDeducted: deductStock,
      // 自取地點存進訂單，之後後台改了地址也不影響舊訂單
      delivery: {
        method: PICKUP_DELIVERY.value,
        recipientName: customerName,
        phone,
        address: (await getSiteInfo()).pickup.address,
        cvsBrand: "",
        cvsStore: "",
      },
      note,
      status: "pending",
      statusHistory: [{ status: "pending", by: admin.nickname }],
      createdBy: admin.nickname,
    });

    if (input.sendEmail && email) {
      after(async () => {
        try {
          await sendOrderConfirmationEmail(orderEmailDataOf(order.toObject()));
        } catch (error) {
          console.error(`人工訂單 ${order.orderNo} 的通知信寄送失敗：`, error);
        }
      });
    }

    revalidatePath("/admin", "layout");
    return { ok: true, message: `已建立人工訂單 ${order.orderNo}。`, orderNo: order.orderNo };
  } catch (error) {
    if (deductStock) {
      await restoreStock(items.map((i) => ({ ...i, productId: i.productId.toString() })));
    }
    console.error("建立人工訂單失敗：", error);
    return { ok: false, message: "建立訂單失敗，請稍後再試。" };
  }
}
