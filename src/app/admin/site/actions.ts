"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { isPolicyKind } from "@/lib/policy-defaults";
import { hasRichContent, sanitizeRichText } from "@/lib/rich-text";
import { DEFAULT_SITE_INFO, SITE_INFO_KEY, policyKey } from "@/lib/site-info";
import { SettingModel } from "@/models/setting";
import { DEFAULT_CLOSED_MESSAGE, MAX_CLOSED_MESSAGE, SHOP_STATUS_KEY } from "@/lib/shop-status";

export type SiteActionResult = { ok: boolean; message: string };

const MAX_TEXT = 120;
const MAX_POLICY = 60_000;

function revalidateSite() {
  revalidatePath("/", "layout");
}

// 公司與聯絡資料、匯款帳號、門市自取：表單欄位名稱是「區塊.欄位」，例如 company.email
export async function saveSiteInfo(_prev: SiteActionResult | null, formData: FormData): Promise<SiteActionResult> {
  const admin = await requireAdmin();
  const value: Record<string, Record<string, string | number>> = {};
  for (const [section, defaults] of Object.entries(DEFAULT_SITE_INFO) as [string, Record<string, string | number>][]) {
    value[section] = {};
    for (const [field, def] of Object.entries(defaults)) {
      const raw = String(formData.get(`${section}.${field}`) ?? "").trim();
      if (typeof def === "number") {
        const n = Number(raw);
        if (!Number.isInteger(n) || n < 1 || n > 365) return { ok: false, message: "天數要是 1～365 的整數。" };
        value[section][field] = n;
      } else {
        if (raw.length > MAX_TEXT) return { ok: false, message: `每個欄位最多 ${MAX_TEXT} 個字。` };
        value[section][field] = raw;
      }
    }
  }
  const email = String(value.company.email);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: "客服信箱格式不正確。" };
  if (value.bank.bankCode && !/^\d{3}$/.test(String(value.bank.bankCode))) return { ok: false, message: "銀行代碼是 3 個數字。" };
  if (value.company.taxId && !/^\d{8}$/.test(String(value.company.taxId))) return { ok: false, message: "統一編號是 8 個數字。" };

  await connectDB();
  await SettingModel.updateOne(
    { key: SITE_INFO_KEY },
    { $set: { value, updatedBy: admin.nickname } },
    { upsert: true },
  );
  revalidateSite();
  return { ok: true, message: "已儲存，網站上的聯絡資料、政策頁和匯款資訊都會一起更新。" };
}

// 退換貨政策、隱私權政策
export async function savePolicy(_prev: SiteActionResult | null, formData: FormData): Promise<SiteActionResult> {
  const admin = await requireAdmin();
  const kind = formData.get("kind");
  if (!isPolicyKind(kind)) return { ok: false, message: "資料不正確，請重新整理後再試。" };
  const raw = String(formData.get("html") ?? "");
  if (!hasRichContent(raw)) return { ok: false, message: "內容不能是空的；想用預設內容請按「還原成預設內容」。" };
  const html = sanitizeRichText(raw);
  if (html.length > MAX_POLICY) return { ok: false, message: "內容太長了，請刪減一些。" };

  await connectDB();
  await SettingModel.updateOne(
    { key: policyKey(kind) },
    { $set: { value: { html, updatedAt: new Date().toISOString() }, updatedBy: admin.nickname } },
    { upsert: true },
  );
  revalidateSite();
  return { ok: true, message: "已儲存，「最後更新」日期也改成今天。" };
}

// 還原成預設內容（刪掉後台改過的版本）
export async function resetPolicy(kind: string): Promise<SiteActionResult> {
  await requireAdmin();
  if (!isPolicyKind(kind)) return { ok: false, message: "資料不正確。" };
  await connectDB();
  await SettingModel.deleteOne({ key: policyKey(kind) });
  revalidateSite();
  return { ok: true, message: "已還原成預設內容。" };
}

// 官網購物開關：關閉時不能加入購物車和結帳，按鈕顯示提示文字
export async function saveShopStatus(_prev: SiteActionResult | null, formData: FormData): Promise<SiteActionResult> {
  const admin = await requireAdmin();
  const open = formData.get("open") === "on";
  const closedMessage = String(formData.get("closedMessage") ?? "").trim() || DEFAULT_CLOSED_MESSAGE;
  if (closedMessage.length > MAX_CLOSED_MESSAGE) return { ok: false, message: `提示文字最多 ${MAX_CLOSED_MESSAGE} 個字。` };
  await connectDB();
  await SettingModel.updateOne(
    { key: SHOP_STATUS_KEY },
    { $set: { value: { open, closedMessage }, updatedBy: admin.nickname } },
    { upsert: true },
  );
  revalidateSite();
  return { ok: true, message: open ? "已開放官網購物，客人可以加入購物車和結帳了。" : "已暫停官網購物，按鈕會顯示提示文字。" };
}
