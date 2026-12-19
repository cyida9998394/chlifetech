"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { placeOrder } from "@/app/order-actions";
import type { CartLine } from "@/lib/cart";
import { specLabel } from "@/lib/product-options";
import {
  MAX_ORDER_NOTE,
  PAYMENT_METHODS,
  isValidCvsReceiverName,
  normalizeMobile,
  shippingFee,
  type PaymentMethod,
  type ShippingSettings,
} from "@/lib/order-options";

const inputClass =
  "m-field rounded-xl border border-line bg-white px-4 py-2.5 text-ink outline-none transition-colors focus:border-brand";
const labelClass = "flex flex-col gap-1.5 text-sm font-medium text-ink/80";

export type PickedStore = { id: string; name: string; address: string; outSide: boolean };

// 結帳：7-11 取貨（綠界電子地圖選門市）＋ 綠界付款（信用卡、ATM、超商代碼）
export default function CheckoutForm({
  lines,
  shipping,
  saved,
  initialStore,
  storeError,
}: {
  lines: CartLine[];
  shipping: ShippingSettings;
  // 會員的預設收件人和手機
  saved: { recipientName: string; phone: string };
  // 剛從電子地圖選回來的門市，或上次用過的門市
  initialStore: PickedStore | null;
  storeError: boolean;
}) {
  const [recipientName, setRecipientName] = useState(saved.recipientName);
  const [phone, setPhone] = useState(saved.phone);
  const [store, setStore] = useState<PickedStore | null>(initialStore);
  const [saveAsDefault, setSaveAsDefault] = useState(true);
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("credit");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(storeError ? "選擇門市失敗，請再試一次。" : "");

  // 電子地圖在另一個視窗選好門市後，會把門市資料傳回這裡
  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.origin !== window.location.origin || e.data?.type !== "ecpay-store") return;
      const s = e.data.store as PickedStore;
      if (s?.id && s?.name) {
        setStore(s);
        setError("");
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  function openMap() {
    const mobile = window.matchMedia("(max-width: 767px)").matches ? "1" : "0";
    const url = `/api/ecpay/map?mobile=${mobile}`;
    const win = window.open(url, "ecpay-map", "width=1020,height=760");
    // 瀏覽器擋掉彈出視窗：直接在這一頁打開地圖（選完會帶著門市回到結帳頁）
    if (!win) window.location.href = url;
  }

  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const fee = shippingFee(shipping, "cvs", subtotal);
  const total = subtotal + fee;
  const nameOk = recipientName === "" || isValidCvsReceiverName(recipientName.trim());
  const phoneOk = phone === "" || Boolean(normalizeMobile(phone));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!store) {
      setError("請先選擇取貨的 7-11 門市。");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await placeOrder({
        recipientName,
        phone,
        storeId: store.id,
        storeName: store.name,
        storeAddress: store.address,
        storeOutSide: store.outSide,
        note,
        paymentMethod,
        saveAsDefault,
      });
      if (res.ok && res.orderNo) {
        window.dispatchEvent(new CustomEvent("cart:updated", { detail: 0 }));
        // 前往綠界付款頁
        window.location.href = `/api/ecpay/pay?order=${encodeURIComponent(res.orderNo)}`;
        return;
      }
      setError(res.message);
    } catch {
      setError("連線失敗，請稍後再試。");
    }
    setSubmitting(false);
  }

  return (
    <form onSubmit={submit} className="m-stagger-children grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="flex flex-col gap-6">
        <section className="flex flex-col gap-5 rounded-2xl border border-line bg-white p-6 sm:p-8">
          <div>
            <p className="text-sm font-medium text-ink/80">配送方式</p>
            <p className="mt-1.5 inline-flex items-center gap-2 rounded-full border border-brand-navy bg-brand-soft px-4 py-2 text-sm text-brand-navy">
              7-ELEVEN 超商取貨
            </p>
          </div>

          {/* 取貨門市：綠界電子地圖 */}
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-ink/80">取貨門市</p>
            {store ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-cream/60 px-4 py-3">
                <div className="text-sm">
                  <p className="font-bold text-ink">
                    7-ELEVEN {store.name}門市 <span className="ml-1 text-xs font-normal tabular-nums text-ink/45">店號 {store.id}</span>
                  </p>
                  {store.address && <p className="mt-0.5 text-xs text-ink/60">{store.address}</p>}
                  {store.outSide && <p className="mt-0.5 text-xs text-amber-700">離島門市</p>}
                </div>
                <button type="button" onClick={openMap} className="m-press rounded-full border border-brand-navy px-4 py-1.5 text-sm font-medium text-brand-navy hover:bg-brand-soft">
                  更換門市
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={openMap}
                className="m-press m-lift w-fit rounded-full bg-brand-navy px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-navy/85"
              >
                📍 選擇 7-11 門市
              </button>
            )}
            <span className="text-xs text-ink/50">會打開 7-ELEVEN 門市地圖，選好後自動帶回。</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              收件人姓名
              <input
                required
                maxLength={10}
                autoComplete="name"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                aria-invalid={!nameOk}
                className={`${inputClass} ${nameOk ? "" : "border-red-400"}`}
              />
              <span className={`text-xs font-normal ${nameOk ? "text-ink/50" : "text-red-600"}`}>
                取貨時要核對證件：中文 2～5 字或英文 4～10 字，不能有數字和符號
              </span>
            </label>
            <label className={labelClass}>
              手機號碼
              <input
                required
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0912345678"
                aria-invalid={!phoneOk}
                className={`${inputClass} ${phoneOk ? "" : "border-red-400"}`}
              />
              <span className={`text-xs font-normal ${phoneOk ? "text-ink/50" : "text-red-600"}`}>商品到店時 7-11 會傳簡訊到這支手機</span>
            </label>
          </div>

          <label className="flex items-center gap-2 text-sm text-ink/70">
            <input type="checkbox" checked={saveAsDefault} onChange={(e) => setSaveAsDefault(e.target.checked)} className="accent-brand-navy" />
            記住這次的收件人、手機和門市（下次結帳自動帶入）
          </label>

          <label className={labelClass}>
            訂單備註（選填）
            <textarea
              maxLength={MAX_ORDER_NOTE}
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className={`${inputClass} resize-y`}
            />
          </label>
        </section>

        <section className="rounded-2xl border border-line bg-white p-6 sm:p-8">
          <fieldset>
            <legend className="mb-3 text-sm font-medium text-ink/80">付款方式</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {PAYMENT_METHODS.map((p) => (
                <label
                  key={p.value}
                  className={`flex cursor-pointer flex-col gap-1 rounded-xl border px-4 py-3 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand ${
                    paymentMethod === p.value ? "border-brand-navy bg-brand-soft text-brand-navy" : "border-line bg-white text-ink/70 hover:border-ink/30"
                  }`}
                >
                  <span className="flex items-center gap-2 font-medium">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={p.value}
                      checked={paymentMethod === p.value}
                      onChange={() => setPaymentMethod(p.value)}
                      className="accent-brand-navy"
                    />
                    {p.label}
                  </span>
                  <span className="text-xs leading-relaxed text-ink/55">{p.hint}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <p className="mt-3 text-xs leading-relaxed text-ink/55">
            🔒 送出訂單後會前往<strong className="font-medium text-ink/70">綠界科技</strong>的安全付款頁，我們不會經手您的信用卡資料。付款完成後系統會自動確認，不需要回報。
          </p>
        </section>
      </div>

      <aside className="flex h-fit flex-col gap-4 rounded-2xl border border-line bg-white p-6 lg:sticky lg:top-28">
        <p className="text-sm font-bold text-ink">訂單內容</p>
        <ul className="flex flex-col gap-3">
          {lines.map((l) => (
            <li key={l.id} className="flex gap-3">
              <span className="relative h-14 w-11 shrink-0 overflow-hidden rounded-md bg-mist">
                {l.imageUrl && <Image src={l.imageUrl} alt="" fill unoptimized sizes="44px" className="object-cover" />}
              </span>
              <span className="min-w-0 flex-1 text-sm">
                <span className="block truncate text-ink">{l.name}</span>
                <span className="block text-xs text-ink/50">
                  {l.customColor ? `自訂 ${l.customColor.toUpperCase()}・` : l.variantName ? `${specLabel(l.variantName, l.colorName)}・` : ""}× {l.quantity}
                </span>
                {l.options && <span className="block text-xs text-ink/50">配色：{l.options}</span>}
              </span>
              <span className="text-sm tabular-nums text-ink">NT${(l.price * l.quantity).toLocaleString()}</span>
            </li>
          ))}
        </ul>
        <dl className="flex flex-col gap-1.5 border-t border-line pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-ink/60">商品小計</dt>
            <dd className="tabular-nums">NT${subtotal.toLocaleString()}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink/60">運費（7-11 取貨）</dt>
            <dd className="tabular-nums">{fee === 0 ? "免運" : `NT$${fee.toLocaleString()}`}</dd>
          </div>
          {shipping.freeOver > 0 && fee > 0 && (
            <p className="text-xs text-ink/50">再買 NT${(shipping.freeOver - subtotal).toLocaleString()} 就免運</p>
          )}
          <div className="mt-2 flex items-baseline justify-between border-t border-line pt-3">
            <dt className="font-bold text-ink">應付金額</dt>
            <dd className="text-2xl font-black tabular-nums text-brand-navy">NT${total.toLocaleString()}</dd>
          </div>
        </dl>
        {error && (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={submitting || !phoneOk || !nameOk}
          className="m-press rounded-full bg-brand-navy px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-brand-navy/85 disabled:opacity-60"
        >
          {submitting ? "建立訂單中⋯" : "確認下單並前往付款"}
        </button>
        <Link href="/account/cart" className="text-center text-xs text-ink/50 hover:text-ink">
          回購物車修改
        </Link>
      </aside>
    </form>
  );
}
