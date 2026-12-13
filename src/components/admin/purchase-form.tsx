"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useState } from "react";
import { savePurchase, type PurchaseResult } from "@/app/admin/purchases/actions";

const inputClass =
  "rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink outline-none transition-colors focus:border-brand";
const labelClass = "flex flex-col gap-1.5 text-sm font-medium text-ink/80";
const hintClass = "text-xs font-normal text-ink/45";

export type PurchaseFormValues = {
  id?: string;
  itemName: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  purchaseDate: string;
  // 進貨日期，空字串 = 待進貨
  receivedDate: string;
  supplier: string;
  note: string;
};

// 後台：新增或修改一筆採購記錄
export default function PurchaseForm({
  initial,
  today,
  suggestions,
}: {
  initial?: PurchaseFormValues;
  today: string;
  // 以前填過的供應商、商品名稱，輸入時會跳出來讓你選
  suggestions: { suppliers: string[]; items: string[] };
}) {
  const router = useRouter();
  const [quantity, setQuantity] = useState(initial?.quantity ?? 1);
  const [unitPrice, setUnitPrice] = useState(initial?.unitPrice ?? 0);
  const [amount, setAmount] = useState(initial?.amount ?? 0);
  // 金額沒有手動改過時，跟著「數量 × 單價」自動算
  const [amountEdited, setAmountEdited] = useState(Boolean(initial && initial.amount !== initial.quantity * initial.unitPrice));
  const shownAmount = amountEdited ? amount : quantity * unitPrice;
  const [received, setReceived] = useState(Boolean(initial?.receivedDate));

  const [state, formAction, pending] = useActionState(async (prev: PurchaseResult | null, formData: FormData) => {
    const result = await savePurchase(prev, formData);
    if (result.ok && !initial?.id) router.push("/admin/purchases");
    else if (result.ok) router.refresh();
    return result;
  }, null);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => formAction(formData));
      }}
      className="flex max-w-3xl flex-col gap-5 rounded-2xl border border-line bg-white p-6 sm:p-8"
    >
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}
      <datalist id="purchase-items">
        {suggestions.items.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>
      <datalist id="purchase-suppliers">
        {suggestions.suppliers.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>

      <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
        <label className={labelClass}>
          商品名稱
          <input name="itemName" required maxLength={60} list="purchase-items" defaultValue={initial?.itemName} className={inputClass} />
          <span className={hintClass}>可以自己輸入，也可以從以前填過的名稱選</span>
        </label>
        <label className={labelClass}>
          採購日期
          <input name="purchaseDate" type="date" required max={today} defaultValue={initial?.purchaseDate ?? today} className={inputClass} />
        </label>
      </div>

      <label className={labelClass}>
        供應商名稱
        <input name="supplier" required maxLength={60} list="purchase-suppliers" defaultValue={initial?.supplier} className={inputClass} />
      </label>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className={labelClass}>
          數量
          <input
            name="quantity"
            type="number"
            min={1}
            step={1}
            required
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          單價 NT$
          <input
            name="unitPrice"
            type="number"
            min={0}
            step={1}
            required
            value={unitPrice}
            onChange={(e) => setUnitPrice(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          金額 NT$
          <input
            name="amount"
            type="number"
            min={0}
            step={1}
            required
            value={shownAmount}
            onChange={(e) => {
              setAmountEdited(true);
              setAmount(Math.max(0, Math.floor(Number(e.target.value) || 0)));
            }}
            className={inputClass}
          />
          <span className={hintClass}>
            {amountEdited ? (
              <button type="button" onClick={() => setAmountEdited(false)} className="underline underline-offset-2 hover:text-ink">
                改回自動計算（{(quantity * unitPrice).toLocaleString()}）
              </button>
            ) : (
              "自動 = 數量 × 單價，有折扣可以直接改"
            )}
          </span>
        </label>
      </div>

      {/* 進貨：貨到了再勾，記下進貨日期 */}
      <div className={`flex flex-wrap items-end gap-4 rounded-xl border px-4 py-3 ${received ? "border-green-200 bg-green-50/50" : "border-amber-200 bg-amber-50/50"}`}>
        <label className="flex items-center gap-2 pb-2 text-sm font-medium text-ink">
          <input type="checkbox" name="received" checked={received} onChange={(e) => setReceived(e.target.checked)} className="h-4 w-4 accent-green-700" />
          已進貨
        </label>
        {received ? (
          <label className="flex flex-col gap-1 text-xs text-ink/60">
            進貨日期
            <input name="receivedDate" type="date" required max={today} defaultValue={initial?.receivedDate || today} className={inputClass} />
          </label>
        ) : (
          <p className="pb-2 text-xs text-amber-800">待進貨：貨到了再回來勾選，或在採購列表直接勾「已進貨」</p>
        )}
      </div>

      <label className={labelClass}>
        備註（選填）
        <textarea name="note" rows={2} maxLength={200} defaultValue={initial?.note} placeholder="例如發票號碼、付款方式" className={`${inputClass} resize-y`} />
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-brand-navy px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-navy/85 disabled:opacity-60"
        >
          {pending ? "儲存中⋯" : initial?.id ? "儲存修改" : "新增採購記錄"}
        </button>
        {state && <span className={`text-sm ${state.ok ? "text-green-700" : "text-red-600"}`}>{state.message}</span>}
      </div>
    </form>
  );
}
