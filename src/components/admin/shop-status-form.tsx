"use client";

import { startTransition, useActionState, useState } from "react";
import { saveShopStatus } from "@/app/admin/site/actions";

// 後台：官網購物開關（付款功能還沒好時先關閉）
export default function ShopStatusForm({ initial }: { initial: { open: boolean; closedMessage: string } }) {
  const [state, formAction, pending] = useActionState(saveShopStatus, null);
  const [open, setOpen] = useState(initial.open);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => formAction(formData));
      }}
      className={`mb-6 flex flex-col gap-4 rounded-2xl border p-6 ${open ? "border-green-200 bg-green-50/40" : "border-amber-200 bg-amber-50/50"}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-ink">官網購物</p>
          <p className="mt-1 text-xs text-ink/55">關閉時，商品頁、客製配色頁和購物車都不能加入購物車或結帳，按鈕會顯示下面的提示文字。</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${open ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
          目前：{open ? "開放購物" : "暫停購物"}
        </span>
      </div>
      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" name="open" checked={open} onChange={(e) => setOpen(e.target.checked)} className="accent-brand-navy" />
        開放客人加入購物車和結帳
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium text-ink/80">
        暫停時按鈕上的文字
        <input
          name="closedMessage"
          defaultValue={initial.closedMessage}
          maxLength={40}
          className="max-w-md rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink outline-none focus:border-brand"
        />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-brand-navy px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-navy/85 disabled:opacity-60"
        >
          {pending ? "儲存中⋯" : "儲存"}
        </button>
        {state && <span className={`text-sm ${state.ok ? "text-green-700" : "text-red-600"}`}>{state.message}</span>}
      </div>
    </form>
  );
}
