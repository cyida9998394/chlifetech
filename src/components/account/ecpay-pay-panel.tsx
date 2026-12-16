import type { OrderView } from "@/components/order-card";

const when = (d: Date | string | null) =>
  d
    ? new Date(d).toLocaleString("zh-TW", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })
    : "";

// 我的訂單：綠界訂單還沒付款時，顯示 ATM 帳號／超商代碼，或「繼續付款」按鈕
export default function EcpayPayPanel({ order }: { order: OrderView }) {
  const e = order.ecpay;
  const payUrl = `/api/ecpay/pay?order=${encodeURIComponent(order.orderNo)}`;
  const box = "rounded-xl border border-brand/30 bg-brand-soft/60 p-4 text-sm";

  if (e.vAccount) {
    return (
      <div className={box}>
        <p className="font-bold text-brand-navy">請在 {when(e.expireAt)} 前完成 ATM 轉帳</p>
        <dl className="mt-2 grid gap-1 sm:grid-cols-[88px_1fr]">
          <dt className="text-ink/55">銀行代碼</dt>
          <dd className="font-bold tabular-nums text-ink select-all">{e.bankCode}</dd>
          <dt className="text-ink/55">轉帳帳號</dt>
          <dd className="font-bold tabular-nums tracking-wider text-ink select-all">{e.vAccount}</dd>
          <dt className="text-ink/55">應付金額</dt>
          <dd className="font-bold tabular-nums text-ink">NT${order.total.toLocaleString()}</dd>
        </dl>
        <p className="mt-2 text-xs leading-relaxed text-ink/55">這是這筆訂單專屬的帳號，請轉入剛好的金額。付款後系統會自動確認，不需要回報；逾期未付款，訂單會自動取消。</p>
      </div>
    );
  }
  if (e.paymentNo) {
    return (
      <div className={box}>
        <p className="font-bold text-brand-navy">請在 {when(e.expireAt)} 前到超商繳費</p>
        <dl className="mt-2 grid gap-1 sm:grid-cols-[88px_1fr]">
          <dt className="text-ink/55">繳費代碼</dt>
          <dd className="font-bold tabular-nums tracking-wider text-ink select-all">{e.paymentNo}</dd>
          <dt className="text-ink/55">應付金額</dt>
          <dd className="font-bold tabular-nums text-ink">NT${order.total.toLocaleString()}</dd>
        </dl>
        <p className="mt-2 text-xs leading-relaxed text-ink/55">
          到 7-ELEVEN、全家、萊爾富或 OK 超商的多媒體機台選「代碼繳費」，輸入繳費代碼並列印繳費單，再到櫃台付款。付款後系統會自動確認；逾期未付款，訂單會自動取消。
        </p>
      </div>
    );
  }
  // 還沒付款（例如關掉了付款頁）：可以繼續付款
  return (
    <div className={`${box} flex flex-wrap items-center justify-between gap-3`}>
      <div>
        <p className="font-bold text-brand-navy">這筆訂單還沒完成付款</p>
        {order.payExpireAt && <p className="mt-0.5 text-xs text-ink/55">請在 {when(order.payExpireAt)} 前完成，逾期訂單會自動取消。</p>}
      </div>
      <a href={payUrl} className="m-press rounded-full bg-brand-navy px-5 py-2 text-sm font-medium text-white hover:bg-brand-navy/85">
        {order.paymentMethod === "credit" ? "繼續付款" : "取得繳費資訊"}
      </a>
    </div>
  );
}
