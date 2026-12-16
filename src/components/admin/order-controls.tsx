"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createShipmentAction, resendOrderEmail, setPaymentStatus, updateOrder } from "@/app/admin/orders/actions";
import { ORDER_STATUSES } from "@/lib/order-options";
import CancelOrderDialog from "@/components/admin/cancel-order-dialog";

// 後台：確認收款（銀行轉帳）、改訂單狀態、填物流單號
export default function OrderControls({
  orderId,
  status,
  trackingNo,
  paymentMethod,
  paymentStatus,
  hasEmail,
  orderNo,
  shipment,
}: {
  orderNo: string;
  orderId: string;
  status: string;
  trackingNo: string;
  paymentMethod: string;
  paymentStatus: "unpaid" | "paid";
  // 人工訂單可能沒有 Email，就不顯示「重寄通知信」
  hasEmail: boolean;
  // 7-11 交貨便：canCreate = 已付款的官網 7-11 訂單、還沒建立寄件單；created = 已建立（可以列印託運單）
  shipment?: { canCreate: boolean; created: boolean };
}) {
  const router = useRouter();
  const [next, setNext] = useState(status);
  const [tracking, setTracking] = useState(trackingNo);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const cancelled = status === "cancelled";

  async function save() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await updateOrder(orderId, next, tracking);
      setMessage({ ok: res.ok, text: res.message });
      if (res.ok) router.refresh();
    } catch {
      setMessage({ ok: false, text: "連線失敗，請稍後再試。" });
    }
    setBusy(false);
  }

  async function togglePaid() {
    const paid = paymentStatus !== "paid";
    if (!paid && !window.confirm("確定要改回「待付款」嗎？")) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await setPaymentStatus(orderId, paid);
      setMessage({ ok: res.ok, text: res.message });
      if (res.ok) router.refresh();
    } catch {
      setMessage({ ok: false, text: "連線失敗，請稍後再試。" });
    }
    setBusy(false);
  }

  async function createShipment() {
    if (!window.confirm("要向綠界建立 7-11 交貨便寄件單嗎？建立後會產生寄件代碼，再列印託運單到 7-11 寄件。")) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await createShipmentAction(orderId);
      setMessage({ ok: res.ok, text: res.message });
      if (res.ok) router.refresh();
    } catch {
      setMessage({ ok: false, text: "連線失敗，請稍後再試。" });
    }
    setBusy(false);
  }

  async function resend() {
    if (!window.confirm("要重寄「訂單成立通知」信給這位會員嗎？")) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await resendOrderEmail(orderId);
      setMessage({ ok: res.ok, text: res.message });
    } catch {
      setMessage({ ok: false, text: "連線失敗，請稍後再試。" });
    }
    setBusy(false);
  }

  if (cancelled) return <span className="text-xs text-ink/40">已取消的訂單不能修改</span>;

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {message && <span className={`text-xs ${message.ok ? "text-green-700" : "text-red-600"}`}>{message.text}</span>}
      {shipment?.canCreate && (
        <button
          type="button"
          onClick={createShipment}
          disabled={busy}
          className="rounded-full bg-[#00704a] px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[#005c3c] disabled:opacity-60"
        >
          建立 7-11 寄件單
        </button>
      )}
      {shipment?.created && (
        <a
          href={`/api/ecpay/logistics/print?id=${orderId}`}
          target="_blank"
          rel="noopener"
          className="rounded-full border border-[#00704a] px-4 py-1.5 text-sm font-medium text-[#00704a] transition-colors hover:bg-[#00704a] hover:text-white"
        >
          列印託運單
        </a>
      )}
      {hasEmail && (
        <button
          type="button"
          onClick={resend}
          disabled={busy}
          className="rounded-full border border-line px-4 py-1.5 text-sm text-ink/60 transition-colors hover:text-ink disabled:opacity-60"
        >
          重寄通知信
        </button>
      )}
      {(paymentMethod === "transfer" || paymentMethod === "store") && (
        <button
          type="button"
          onClick={togglePaid}
          disabled={busy}
          className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors disabled:opacity-60 ${
            paymentStatus === "paid"
              ? "border border-line text-ink/60 hover:text-ink"
              : "bg-green-700 text-white hover:bg-green-800"
          }`}
        >
          {paymentStatus === "paid" ? "改回待付款" : "確認收款"}
        </button>
      )}
      <input
        value={tracking}
        onChange={(e) => setTracking(e.target.value)}
        maxLength={40}
        placeholder="物流單號（選填）"
        aria-label="物流單號"
        className="w-40 rounded-full border border-line px-3 py-1.5 text-sm outline-none focus:border-brand"
      />
      <select
        value={next}
        onChange={(e) => setNext(e.target.value)}
        aria-label="訂單狀態"
        className="rounded-full border border-line bg-white px-3 py-1.5 text-sm outline-none focus:border-brand"
      >
        {/* 「已取消」要用旁邊的「取消訂單」按鈕，輸入驗證碼才能取消 */}
        {ORDER_STATUSES.filter((s) => s.value !== "cancelled").map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={save}
        disabled={busy}
        className="rounded-full bg-brand-navy px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-brand-navy/85 disabled:opacity-60"
      >
        {busy ? "儲存中" : "儲存"}
      </button>
      <CancelOrderDialog orderId={orderId} orderNo={orderNo} disabled={busy} />
    </div>
  );
}
