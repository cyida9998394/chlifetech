"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createManualOrder } from "@/app/admin/orders/manual-actions";
import Fill from "@/components/fill";
import { MAX_ITEM_NOTE, MAX_ORDER_NOTE, MAX_RECIPIENT_NAME, isValidPhone } from "@/lib/order-options";
import { ORIGINAL_COLOR, PALETTES, type PaletteKey } from "@/lib/custom-colors";

export type ManualOrderProduct = {
  id: string;
  name: string;
  productNo: string;
  price: number;
  stock: number;
  // 還沒上架（草稿）的產品也可以下人工訂單
  draft: boolean;
  // 客製品（有開客製配色的商品）：接單製作、不扣庫存
  madeToOrder: boolean;
  variantLabel: string;
  variants: {
    name: string;
    stock: number;
    // 款式底下的顏色（沒有分顏色就是空的）
    colors: { name: string; stock: number }[];
    parts: { label: string; palette: PaletteKey }[];
  }[];
};

// colors：客製配色（部位 → 顏色名稱，空字串 = 原色）
type Line = {
  key: number;
  productId: string;
  variantName: string;
  // 款式底下的顏色
  colorName: string;
  quantity: number;
  price: number;
  note: string;
  colors: Record<string, string>;
};

const inputClass =
  "rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink outline-none transition-colors focus:border-brand";
const labelClass = "flex flex-col gap-1.5 text-sm font-medium text-ink/80";

let nextKey = 1;

export default function ManualOrderForm({
  products,
  today,
  pickupAddress,
}: {
  products: ManualOrderProduct[];
  today: string;
  // 後台「網站資訊」設定的門市自取地點
  pickupAddress: string;
}) {
  const router = useRouter();
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [lineId, setLineId] = useState("");
  const [orderDate, setOrderDate] = useState(today);
  const [lines, setLines] = useState<Line[]>([{ key: 0, productId: "", variantName: "", colorName: "", quantity: 1, price: 0, note: "", colors: {} }]);
  const [paymentMethod, setPaymentMethod] = useState<"store" | "transfer">("store");
  const [paid, setPaid] = useState(false);
  const [deductStock, setDeductStock] = useState(true);
  const [sendEmail, setSendEmail] = useState(false);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const productOf = (id: string) => products.find((p) => p.id === id);
  const total = lines.reduce((sum, l) => sum + (l.productId ? l.price * l.quantity : 0), 0);
  const phoneOk = phone === "" || isValidPhone(phone);

  function patch(key: number, values: Partial<Line>) {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...values } : l)));
  }

  function pickProduct(key: number, productId: string) {
    const p = productOf(productId);
    // 換商品時帶入原價，之後可以改（例如親友價）
    const first = p?.variants[0];
    patch(key, { productId, variantName: first?.name ?? "", colorName: first?.colors[0]?.name ?? "", price: p?.price ?? 0, colors: {} });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await createManualOrder({
        customerName,
        phone,
        email,
        lineId,
        orderDate,
        items: lines.filter((l) => l.productId).map(({ productId, variantName, colorName, quantity, price, note, colors }) => ({ productId, variantName, colorName, quantity, price, note, colors })),
        paymentMethod,
        paid,
        deductStock,
        sendEmail,
        note,
      });
      if (res.ok && res.orderNo) {
        router.push(`/admin/orders?q=${encodeURIComponent(res.orderNo)}`);
        return;
      }
      setError(res.message);
    } catch {
      setError("連線失敗，請稍後再試。");
    }
    setSubmitting(false);
  }

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="flex flex-col gap-6">
        <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <p className="text-sm font-bold text-ink">訂購人</p>
            <label className="flex items-center gap-2 text-xs font-medium text-ink/70">
              下單日期
              <input
                type="date"
                required
                max={today}
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className="rounded-lg border border-line bg-white px-3 py-1.5 text-sm text-ink outline-none focus:border-brand"
              />
            </label>
          </div>
          {orderDate !== today && (
            <p className="-mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
              補登 {orderDate} 的訂單：訂單編號和報表都會算在這一天。
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              姓名
              <input required maxLength={MAX_RECIPIENT_NAME} value={customerName} onChange={(e) => setCustomerName(e.target.value)} className={inputClass} />
            </label>
            <label className={labelClass}>
              聯絡電話
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0912-345-678"
                aria-invalid={!phoneOk}
                className={`${inputClass} ${phoneOk ? "" : "border-red-400"}`}
              />
              {!phoneOk && <span className="text-xs font-normal text-red-600">請輸入手機或市話號碼</span>}
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              LINE ID（選填）
              <input
                value={lineId}
                onChange={(e) => setLineId(e.target.value.replace(/\s/g, ""))}
                maxLength={50}
                autoComplete="off"
                placeholder="例如 chenghe123"
                className={inputClass}
              />
            </label>
            <label className={labelClass}>
              Email（選填）
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="要寄訂單通知信才需要填" className={inputClass} />
            </label>
          </div>
        </section>

        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-6">
          <p className="text-sm font-bold text-ink">商品</p>
          {lines.map((l) => {
            const p = productOf(l.productId);
            const variant = p?.variants.find((v) => v.name === l.variantName);
            const subColor = variant?.colors.find((c) => c.name === l.colorName);
            const stock = p ? (p.variants.length > 0 ? ((variant?.colors.length ? subColor?.stock : variant?.stock) ?? 0) : p.stock) : null;
            return (
              <div key={l.key} className="flex flex-wrap items-end gap-2 rounded-xl border border-line bg-cream/40 p-3">
                <label className="flex min-w-0 flex-1 basis-56 flex-col gap-1 text-xs text-ink/60">
                  商品
                  <select required value={l.productId} onChange={(e) => pickProduct(l.key, e.target.value)} className={inputClass}>
                    <option value="">選擇商品</option>
                    {products.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                        {o.draft ? "（草稿）" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                {p && p.variants.length > 0 && (
                  <label className="flex basis-36 flex-col gap-1 text-xs text-ink/60">
                    {p.variantLabel}
                    <select
                      required
                      value={l.variantName}
                      onChange={(e) =>
                        patch(l.key, {
                          variantName: e.target.value,
                          colorName: p.variants.find((v) => v.name === e.target.value)?.colors[0]?.name ?? "",
                          colors: {},
                        })
                      }
                      className={inputClass}
                    >
                      {p.variants.map((v) => (
                        <option key={v.name} value={v.name}>
                          {v.name}（庫存 {v.stock}）
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {variant && variant.colors.length > 0 && (
                  <label className="flex basis-32 flex-col gap-1 text-xs text-ink/60">
                    顏色
                    <select required value={l.colorName} onChange={(e) => patch(l.key, { colorName: e.target.value })} className={inputClass}>
                      {variant.colors.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}（庫存 {c.stock}）
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="flex w-20 flex-col gap-1 text-xs text-ink/60">
                  數量
                  <input
                    type="number"
                    min={1}
                    max={999}
                    required
                    value={l.quantity}
                    onChange={(e) => patch(l.key, { quantity: Math.max(1, Math.floor(Number(e.target.value) || 1)) })}
                    className={inputClass}
                  />
                </label>
                <label className="flex w-28 flex-col gap-1 text-xs text-ink/60">
                  單價 NT$
                  <input
                    type="number"
                    min={0}
                    required
                    value={l.price}
                    onChange={(e) => patch(l.key, { price: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
                    className={inputClass}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setLines((prev) => (prev.length > 1 ? prev.filter((x) => x.key !== l.key) : prev))}
                  disabled={lines.length <= 1}
                  aria-label="移除這項商品"
                  className="mb-2 rounded px-2 py-1 text-sm text-ink/40 hover:text-red-600 disabled:opacity-30"
                >
                  ✕
                </button>
                {/* 客製商品：每個換色部位一個下拉選單 */}
                {variant && variant.parts.length > 0 && (
                  <div className="grid basis-full gap-2 rounded-lg border border-brand-navy/15 bg-white p-2.5 sm:grid-cols-3">
                    <p className="text-xs font-medium text-brand-navy sm:col-span-3">客製配色</p>
                    {variant.parts.map((part) => {
                      const palette = PALETTES[part.palette];
                      return (
                        <label key={part.label} className="flex flex-col gap-1 text-xs text-ink/60">
                          {part.label}
                          <select
                            value={l.colors[part.label] ?? ""}
                            onChange={(e) => patch(l.key, { colors: { ...l.colors, [part.label]: e.target.value } })}
                            className={inputClass}
                          >
                            <option value="">{palette.allowOriginal ? ORIGINAL_COLOR : "未指定"}</option>
                            {palette.colors.map((c) => (
                              <option key={c.name} value={c.name}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      );
                    })}
                    <p className="text-[11px] text-ink/45 sm:col-span-3">
                      全部維持原色就是原色款；有換顏色的話，{variant.parts.filter((x) => !PALETTES[x.palette].allowOriginal).map((x) => x.label).join("、") || "所有部位"}也要選。
                    </p>
                  </div>
                )}
                <label className="flex basis-full flex-col gap-1 text-xs text-ink/60">
                  客製化備註（選填）
                  <textarea
                    rows={2}
                    maxLength={MAX_ITEM_NOTE}
                    value={l.note}
                    onChange={(e) => patch(l.key, { note: e.target.value })}
                    placeholder="例如：螢幕放小狗照片、背面刻字 Amy"
                    className={`${inputClass} resize-y`}
                  />
                </label>
                {p && (
                  <p className="basis-full text-xs text-ink/50">
                    原價 NT${p.price.toLocaleString()}
                    {p.madeToOrder ? (
                      <span className="ml-1 font-medium text-brand-navy">・客製品，接單製作、不扣庫存</span>
                    ) : (
                      <>
                        {stock !== null && `・目前庫存 ${stock}`}
                        {deductStock && stock !== null && l.quantity > stock && <span className="ml-2 text-red-600">庫存不夠</span>}
                      </>
                    )}
                  </p>
                )}
              </div>
            );
          })}
          <button
            type="button"
            onClick={() => setLines((prev) => [...prev, { key: nextKey++, productId: "", variantName: "", colorName: "", quantity: 1, price: 0, note: "", colors: {} }])}
            className="self-start rounded-full border border-brand-navy px-4 py-1.5 text-xs font-medium text-brand-navy transition-colors hover:bg-brand-navy hover:text-white"
          >
            ＋ 再加一項商品
          </button>
        </section>

        <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6">
          <div>
            <p className="text-sm font-bold text-ink">取貨方式：門市自取（免運費）</p>
            <p className="mt-1 text-xs text-ink/50">
              地點：<Fill value={pickupAddress} />
            </p>
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium text-ink/80">付款方式</legend>
            <div className="flex flex-wrap gap-2">
              {[
                { value: "store" as const, label: "到店付款" },
                { value: "transfer" as const, label: "銀行轉帳" },
              ].map((o) => (
                <label
                  key={o.value}
                  className={`flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm ${
                    paymentMethod === o.value ? "border-brand-navy bg-brand-soft text-brand-navy" : "border-line text-ink/70"
                  }`}
                >
                  <input type="radio" name="paymentMethod" checked={paymentMethod === o.value} onChange={() => setPaymentMethod(o.value)} className="accent-brand-navy" />
                  {o.label}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} className="accent-brand-navy" />
            已經收到款項
          </label>
          <label className="flex items-start gap-2 text-sm text-ink">
            <input type="checkbox" checked={deductStock} onChange={(e) => setDeductStock(e.target.checked)} className="mt-0.5 accent-brand-navy" />
            <span>
              扣庫存
              <span className="block text-xs text-ink/50">
                商品是從網站庫存拿的就勾；另外準備、不想影響網站庫存就取消。客製品（例如墨水屏鑰匙圈）不管有沒有勾都不扣庫存
              </span>
            </span>
          </label>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} className="accent-brand-navy" />
            寄訂單通知信給訂購人（需要填 Email）
          </label>
          <label className={labelClass}>
            備註（選填）
            <textarea maxLength={MAX_ORDER_NOTE} rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="例如：週六下午來拿" className={`${inputClass} resize-y`} />
          </label>
        </section>
      </div>

      <aside className="flex h-fit flex-col gap-4 rounded-2xl border border-line bg-white p-6 lg:sticky lg:top-28">
        <p className="text-sm font-bold text-ink">訂單金額</p>
        <dl className="flex flex-col gap-1.5 text-sm">
          <div className="flex justify-between">
            <dt className="text-ink/60">商品小計</dt>
            <dd className="tabular-nums">NT${total.toLocaleString()}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink/60">運費</dt>
            <dd>免運</dd>
          </div>
          <div className="mt-2 flex items-baseline justify-between border-t border-line pt-3">
            <dt className="font-bold text-ink">總計</dt>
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
          disabled={submitting || !phoneOk}
          className="rounded-full bg-brand-navy px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-brand-navy/85 disabled:opacity-60"
        >
          {submitting ? "建立中⋯" : "建立人工訂單"}
        </button>
      </aside>
    </form>
  );
}
