import "server-only";
import { cache } from "react";
import { connectDB } from "@/lib/db";
import { BANK_ACCOUNT, COMPANY, PICKUP_STORE, POLICY_UPDATED_AT } from "@/lib/company";
import { DEFAULT_POLICIES, type PolicyKind } from "@/lib/policy-defaults";
import { sanitizeRichText } from "@/lib/rich-text";
import { SettingModel } from "@/models/setting";
import type { SiteInfo } from "@/lib/site-info-types";

// 網站資訊（公司與聯絡資料、匯款帳號、門市自取）：後台「網站資訊」可以改，存在設定 siteInfo；
// 還沒設定的欄位用 company.ts 的預設值
export const SITE_INFO_KEY = "siteInfo";
export const policyKey = (kind: PolicyKind) => `policy:${kind}`;

export const DEFAULT_SITE_INFO: SiteInfo = {
  company: { ...COMPANY },
  bank: { ...BANK_ACCOUNT },
  pickup: { ...PICKUP_STORE },
};

function mergeSection<T extends Record<string, string | number>>(defaults: T, saved: unknown): T {
  const out = { ...defaults };
  if (!saved || typeof saved !== "object") return out;
  for (const key of Object.keys(defaults) as (keyof T)[]) {
    const value = (saved as Record<string, unknown>)[key as string];
    if (typeof defaults[key] === "number") {
      if (Number.isInteger(value) && (value as number) > 0) out[key] = value as T[keyof T];
    } else if (typeof value === "string") {
      out[key] = value.trim() as T[keyof T];
    }
  }
  return out;
}

// 同一次請求裡只讀一次資料庫
export const getSiteInfo = cache(async (): Promise<SiteInfo> => {
  await connectDB();
  const row = await SettingModel.findOne({ key: SITE_INFO_KEY }).lean();
  const v = (row?.value ?? {}) as Partial<Record<keyof SiteInfo, unknown>>;
  return {
    company: mergeSection(DEFAULT_SITE_INFO.company, v.company),
    bank: mergeSection(DEFAULT_SITE_INFO.bank, v.bank),
    pickup: mergeSection(DEFAULT_SITE_INFO.pickup, v.pickup),
  };
});

// 政策內容：後台改過就用改過的，否則用預設內容
export const getPolicy = cache(async (kind: PolicyKind) => {
  await connectDB();
  const row = await SettingModel.findOne({ key: policyKey(kind) }).lean();
  const v = row?.value as { html?: string; updatedAt?: string } | undefined;
  const custom = typeof v?.html === "string" && v.html.trim() !== "";
  const updatedAt = custom && v?.updatedAt ? new Date(v.updatedAt) : null;
  return {
    html: custom ? (v!.html as string) : DEFAULT_POLICIES[kind],
    custom,
    updatedLabel: updatedAt && !Number.isNaN(updatedAt.getTime()) ? formatPolicyDate(updatedAt) : POLICY_UPDATED_AT,
  };
});

export function formatPolicyDate(d: Date) {
  const t = new Date(d.getTime() + 8 * 60 * 60 * 1000);
  return `${t.getUTCFullYear()} 年 ${t.getUTCMonth() + 1} 月 ${t.getUTCDate()} 日`;
}

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

const FILL = '<span class="policy-fill">請填寫</span>';

// 政策 HTML → 顯示用：先清乾淨，再把 {客服信箱} 這些代號換成網站資訊；還沒填的顯示黃色「請填寫」
export function renderPolicy(html: string, info: SiteInfo) {
  const c = info.company;
  const values: Record<string, string> = {
    公司名稱: c.name,
    品牌名稱: c.brand,
    統一編號: c.taxId,
    客服信箱: c.email,
    客服電話: c.phone,
    服務時間: c.serviceHours,
    公司地址: c.address,
    退款天數: String(c.refundDays || ""),
  };
  return sanitizeRichText(html).replace(/\{(公司名稱|品牌名稱|統一編號|客服信箱|客服電話|服務時間|公司地址|退款天數)\}/g, (_, key: string) =>
    values[key] ? escapeHtml(values[key]) : FILL,
  );
}
