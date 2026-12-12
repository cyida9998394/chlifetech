"use client";

import { startTransition, useActionState } from "react";
import { saveSiteInfo } from "@/app/admin/site/actions";
import type { SiteInfo } from "@/lib/site-info-types";

const inputClass =
  "rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink outline-none transition-colors focus:border-brand";
const labelClass = "flex flex-col gap-1.5 text-sm font-medium text-ink/80";
const hintClass = "text-xs font-normal text-ink/45";

type Field = { name: string; label: string; placeholder?: string; hint?: string; type?: "number"; wide?: boolean };

const SECTIONS: { key: keyof SiteInfo; title: string; desc: string; fields: Field[] }[] = [
  {
    key: "company",
    title: "公司與聯絡資料",
    desc: "顯示在「聯絡我們」頁面；政策內文裡的 {客服信箱} 等代號也會換成這裡的內容。",
    fields: [
      { name: "name", label: "公司名稱" },
      { name: "brand", label: "品牌名稱" },
      { name: "taxId", label: "統一編號", placeholder: "8 個數字" },
      { name: "email", label: "客服信箱", placeholder: "service@chlifetech.com.tw" },
      { name: "phone", label: "客服電話", placeholder: "02-1234-5678" },
      { name: "serviceHours", label: "服務時間", placeholder: "週一至週五 10:00–18:00（國定假日除外）" },
      { name: "address", label: "公司地址", wide: true },
      { name: "refundDays", label: "退款天數", type: "number", hint: "收到退貨、確認無誤後幾個工作天內退款" },
    ],
  },
  {
    key: "bank",
    title: "匯款帳號",
    desc: "客人選銀行轉帳時，在「我的訂單」和訂單通知信看到的帳號。四個欄位都填好，通知信才會附上帳號。",
    fields: [
      { name: "bankName", label: "銀行名稱", placeholder: "國泰世華銀行 台北分行" },
      { name: "bankCode", label: "銀行代碼", placeholder: "013" },
      { name: "accountNo", label: "帳號" },
      { name: "accountName", label: "戶名" },
      { name: "payWithinDays", label: "轉帳期限（天）", type: "number", hint: "下單後幾天內要完成轉帳" },
    ],
  },
  {
    key: "pickup",
    title: "門市自取",
    desc: "人工訂單的自取地點，會顯示在訂單和通知信上。",
    fields: [
      { name: "address", label: "自取地址", wide: true },
      { name: "hours", label: "取貨時間", placeholder: "週一至週五 10:00–18:00" },
      { name: "note", label: "取貨提醒", wide: true },
    ],
  },
];

// 後台「網站資訊」：公司與聯絡資料、匯款帳號、門市自取
export default function SiteInfoForm({ initial }: { initial: SiteInfo }) {
  const [state, formAction, pending] = useActionState(saveSiteInfo, null);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => formAction(formData));
      }}
      className="flex flex-col gap-6"
    >
      {SECTIONS.map((section) => {
        const values = initial[section.key] as Record<string, string | number>;
        return (
          <section key={section.key} className="rounded-2xl border border-line bg-white p-6">
            <p className="text-sm font-bold text-ink">{section.title}</p>
            <p className="mt-1 mb-4 text-xs text-ink/50">{section.desc}</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {section.fields.map((f) => (
                <label key={f.name} className={`${labelClass} ${f.wide ? "sm:col-span-2" : ""}`}>
                  {f.label}
                  <input
                    name={`${section.key}.${f.name}`}
                    type={f.type ?? "text"}
                    min={f.type === "number" ? 1 : undefined}
                    max={f.type === "number" ? 365 : undefined}
                    required={f.type === "number"}
                    maxLength={f.type === "number" ? undefined : 120}
                    defaultValue={values[f.name] ?? ""}
                    placeholder={f.placeholder}
                    className={`${inputClass} ${f.type === "number" ? "w-32" : ""}`}
                  />
                  {f.hint && <span className={hintClass}>{f.hint}</span>}
                </label>
              ))}
            </div>
          </section>
        );
      })}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-brand-navy px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-navy/85 disabled:opacity-60"
        >
          {pending ? "儲存中⋯" : "儲存網站資訊"}
        </button>
        {state && <span className={`text-sm ${state.ok ? "text-green-700" : "text-red-600"}`}>{state.message}</span>}
      </div>
    </form>
  );
}
