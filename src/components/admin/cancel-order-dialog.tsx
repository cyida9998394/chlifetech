"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { cancelOrder, requestCancelOrderCode } from "@/app/admin/orders/actions";

const RESEND_COOLDOWN_SECONDS = 60;

// 後台取消訂單：要輸入寄到管理者信箱的 6 位數驗證碼，由伺服器檢查
export default function CancelOrderDialog({ orderId, orderNo, disabled }: { orderId: string; orderNo: string; disabled?: boolean }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [code, setCode] = useState("");
  const [sending, setSending] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; message: string } | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function sendCode() {
    setSending(true);
    try {
      const result = await requestCancelOrderCode(orderId);
      setMessage(result);
      if (result.ok) setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch {
      setMessage({ ok: false, message: "寄送失敗，請稍後再試。" });
    }
    setSending(false);
  }

  function open() {
    if (!window.confirm(`確定要取消訂單 ${orderNo} 嗎？取消後就不能再修改。`)) return;
    setCode("");
    setMessage(null);
    dialogRef.current?.showModal();
    sendCode();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const result = await cancelOrder(orderId, code);
      setMessage(result);
      if (result.ok) {
        dialogRef.current?.close();
        router.refresh();
      }
    } catch {
      setMessage({ ok: false, message: "連線失敗，請稍後再試。" });
    }
    setSubmitting(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        disabled={disabled}
        className="rounded-full border border-red-200 px-4 py-1.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
      >
        取消訂單
      </button>
      <dialog
        ref={dialogRef}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-line bg-white p-6 text-left shadow-xl backdrop:bg-ink/40"
      >
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div>
            <p className="text-base font-bold text-ink">取消訂單</p>
            <p className="mt-1 text-sm text-ink/60">
              訂單 <span className="font-medium tabular-nums text-ink">{orderNo}</span>，取消後庫存會補回去，訂單就不能再修改。
            </p>
          </div>
          <p className="rounded-xl bg-mist px-4 py-3 text-xs text-ink/60">
            {sending ? "正在寄送驗證碼到你的信箱⋯" : "請到你的管理者信箱收信，輸入信中的 6 位數驗證碼。"}
          </p>
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            placeholder="6 位數驗證碼"
            aria-label="驗證碼"
            className="rounded-xl border border-line px-4 py-2.5 text-center tracking-[0.4em] text-ink outline-none focus:border-ink"
          />
          {message && <p className={`text-sm ${message.ok ? "text-green-700" : "text-red-600"}`}>{message.message}</p>}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={sendCode}
              disabled={sending || cooldown > 0}
              className="text-xs font-medium text-ink underline underline-offset-4 disabled:text-ink/40 disabled:no-underline"
            >
              {cooldown > 0 ? `${cooldown} 秒後可重新寄送` : "重新寄送驗證碼"}
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="rounded-full px-4 py-2 text-sm font-medium text-ink/60 hover:text-ink"
              >
                返回
              </button>
              <button
                type="submit"
                disabled={submitting || code.length !== 6}
                className="rounded-full bg-red-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-40"
              >
                {submitting ? "取消中" : "確定取消"}
              </button>
            </div>
          </div>
        </form>
      </dialog>
    </>
  );
}
