"use server";

import { isValidObjectId } from "mongoose";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { MAX_PRICE } from "@/lib/product-options";
import { PurchaseModel } from "@/models/purchase";

export type PurchaseResult = { ok: boolean; message: string; id?: string };

const MAX_NAME = 60;
const MAX_NOTE = 200;
const MAX_QUANTITY = 1_000_000;

function isValidDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(value).getTime());
}

function readInt(formData: FormData, key: string) {
  const raw = String(formData.get(key) ?? "").trim();
  const n = Number(raw);
  return raw !== "" && Number.isInteger(n) ? n : null;
}

// 新增或修改採購記錄：有 id 就是修改
export async function savePurchase(_prev: PurchaseResult | null, formData: FormData): Promise<PurchaseResult> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const itemName = String(formData.get("itemName") ?? "").trim();
  const supplier = String(formData.get("supplier") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  const purchaseDate = String(formData.get("purchaseDate") ?? "").trim();
  const received = formData.get("received") === "on";
  const receivedDate = received ? String(formData.get("receivedDate") ?? "").trim() : "";
  const quantity = readInt(formData, "quantity");
  const unitPrice = readInt(formData, "unitPrice");
  const amount = readInt(formData, "amount");

  if (!itemName || itemName.length > MAX_NAME) return { ok: false, message: `請輸入商品名稱（最多 ${MAX_NAME} 個字）。` };
  if (quantity === null || quantity < 1 || quantity > MAX_QUANTITY) return { ok: false, message: "數量要是 1 以上的整數。" };
  if (unitPrice === null || unitPrice < 0 || unitPrice > MAX_PRICE) return { ok: false, message: "單價要是 0 以上的整數。" };
  if (amount === null || amount < 0 || amount > MAX_PRICE * 100) return { ok: false, message: "金額要是 0 以上的整數。" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(purchaseDate) || Number.isNaN(new Date(purchaseDate).getTime())) {
    return { ok: false, message: "請選擇採購日期。" };
  }
  if (received && !isValidDate(receivedDate)) return { ok: false, message: "請選擇進貨日期。" };
  if (received && receivedDate < purchaseDate) return { ok: false, message: "進貨日期不能早於採購日期。" };
  if (!supplier || supplier.length > MAX_NAME) return { ok: false, message: `請輸入供應商名稱（最多 ${MAX_NAME} 個字）。` };
  if (note.length > MAX_NOTE) return { ok: false, message: `備註最多 ${MAX_NOTE} 個字。` };

  const data = { itemName, quantity, unitPrice, amount, purchaseDate, receivedDate, supplier, note };
  await connectDB();
  if (id) {
    if (!isValidObjectId(id)) return { ok: false, message: "找不到這筆採購記錄。" };
    const updated = await PurchaseModel.findByIdAndUpdate(id, { $set: { ...data, updatedBy: admin.nickname } });
    if (!updated) return { ok: false, message: "找不到這筆採購記錄，可能已被刪除。" };
    revalidatePath("/admin/purchases");
    return { ok: true, message: "已儲存。", id };
  }
  const created = await PurchaseModel.create({ ...data, createdBy: admin.nickname });
  revalidatePath("/admin/purchases");
  return { ok: true, message: "已新增採購記錄。", id: created._id.toString() };
}

export async function deletePurchase(id: string): Promise<PurchaseResult> {
  await requireAdmin();
  if (!isValidObjectId(id)) return { ok: false, message: "找不到這筆採購記錄。" };
  await connectDB();
  const removed = await PurchaseModel.findByIdAndDelete(id);
  if (!removed) return { ok: false, message: "找不到這筆採購記錄，可能已被刪除。" };
  revalidatePath("/admin/purchases");
  return { ok: true, message: "已刪除。" };
}

// 列表上直接勾「已進貨」：記下進貨日期（預設今天）；取消勾選就改回待進貨
export async function setReceived(id: string, receivedDate: string): Promise<PurchaseResult> {
  const admin = await requireAdmin();
  if (!isValidObjectId(id)) return { ok: false, message: "找不到這筆採購記錄。" };
  if (receivedDate && !isValidDate(receivedDate)) return { ok: false, message: "進貨日期格式不正確。" };
  await connectDB();
  const p = await PurchaseModel.findById(id, { purchaseDate: 1 }).lean();
  if (!p) return { ok: false, message: "找不到這筆採購記錄，可能已被刪除。" };
  if (receivedDate && receivedDate < p.purchaseDate) return { ok: false, message: "進貨日期不能早於採購日期。" };
  await PurchaseModel.updateOne({ _id: id }, { $set: { receivedDate, updatedBy: admin.nickname } });
  revalidatePath("/admin/purchases");
  return { ok: true, message: receivedDate ? `已標記進貨（${receivedDate}）。` : "已改回待進貨。" };
}
