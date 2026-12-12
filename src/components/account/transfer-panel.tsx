"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { reportTransfer } from "@/app/order-actions";
import Fill from "@/components/fill";
import type { BankInfo } from "@/lib/site-info-types";

// 會員「我的訂單」：銀行轉帳還沒付款的訂單，顯示匯款帳號和回報末五碼的欄位
export default function TransferPanel({
  orderId,
  total,
  reported,
  bank: BANK_ACCOUNT,
}: {
  orderId: string;
  total: number;
  // 已經回報過的末五碼
  reported: string;
  // 匯款帳號（後台「網站資訊」設定）
  bank: BankInfo;
}) {
  const router = useRouter();
  const [last5, setLast5] = useState(reported);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const res = await reportTransfer(orderId, last5);
      setMessage({ ok: res.ok, text: res.message });
      if (res.ok) router.refresh();
    } catch {
      setMessage({ ok: false, text: "連線失敗，請稍後再試。" });
    }
    setBusy(false);
  }

  const rows = [
    { label: "銀行", value: BANK_ACCOUNT.bankName },
    { label: "銀行代碼", value: BANK_ACCOUNT.bankCode },
    { label: "帳號", value: BANK_ACCOUNT.accountNo },
    { label: "戶名", value: BANK_ACCOUNT.accountName },
  ];

  return (
    <div className="rounded-xl bg-cream/70 p-4 text-sm">
      <p className="font-medium text-ink">
        請轉帳 <span className="tabular-nums text-brand-navy">NT${total.toLocaleString()}</span> 到以下帳戶
      </p>
      <dl className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
        {rows.map((r) => (
          <div key={r.label} className="flex gap-2">
            <dt className="w-16 shrink-0 text-ink/50">{r.label}</dt>
            <dd className="select-all tabular-nums text-ink">
              <Fill value={r.value} />
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-ink/50">
        請在下單後 {BANK_ACCOUNT.payWithinDays} 天內完成轉帳，逾期未付款的訂單可能會被取消。
      </p>

      <form onSubmit={submit} className="mt-3 flex flex-wrap items-center gap-2">
        <label htmlFor={`last5-${orderId}`} className="text-xs text-ink/60">
          {reported ? "已回報末五碼，可以修改：" : "轉帳後請回報帳號末五碼："}
        </label>
        <input
          id={`last5-${orderId}`}
          value={last5}
          onChange={(e) => setLast5(e.target.value.replace(/\D/g, "").slice(0, 5))}
          inputMode="numeric"
          pattern="\d{5}"
          required
          placeholder="12345"
          className="w-24 rounded-full border border-line bg-white px-3 py-1.5 text-sm tabular-nums outline-none focus:border-brand"
        />
        <button
          type="submit"
          disabled={busy || last5.length !== 5}
          className="rounded-full bg-brand-navy px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-brand-navy/85 disabled:opacity-50"
        >
          {busy ? "送出中" : "回報"}
        </button>
        {message && <span className={`text-xs ${message.ok ? "text-green-700" : "text-red-600"}`}>{message.text}</span>}
      </form>
    </div>
  );
}
