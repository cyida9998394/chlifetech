"use client";

import { startTransition, useActionState } from "react";
import { updateShippingInfo } from "@/app/account/actions";
import { ActionMessage, buttonClass, inputClass, labelClass } from "@/components/account/ui";
import { MAX_RECIPIENT_NAME, type ShippingInfo } from "@/lib/order-options";

const hintClass = "text-xs font-normal text-ink/50";

// 會員資料頁的「收件資料」：存起來之後，結帳時自動帶入
export default function ShippingInfoForm({
  initial,
  store,
}: {
  initial: ShippingInfo;
  // 上次結帳選的 7-11 門市
  store: { id: string; name: string; address: string } | null;
}) {
  const [state, formAction, pending] = useActionState(updateShippingInfo, null);

  return (
    <form
      // 不用 <form action>：React 送出後會自動重設表單
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => formAction(formData));
      }}
      className="flex flex-col gap-5"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          收件人
          <input
            name="recipientName"
            maxLength={MAX_RECIPIENT_NAME}
            autoComplete="name"
            defaultValue={initial.recipientName}
            className={inputClass}
          />
          <span className={hintClass}>7-11 取貨要核對證件，請填真實姓名（中文 2～5 字）</span>
        </label>
        <label className={labelClass}>
          手機號碼
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            defaultValue={initial.phone}
            placeholder="0912345678"
            className={inputClass}
          />
        </label>
      </div>
      <div className="rounded-xl border border-line bg-cream/60 px-4 py-3 text-sm">
        <p className="font-medium text-ink/80">常用取貨門市</p>
        {store ? (
          <p className="mt-1 text-ink">
            7-ELEVEN {store.name}門市 <span className="text-xs tabular-nums text-ink/45">店號 {store.id}</span>
            {store.address && <span className="mt-0.5 block text-xs text-ink/55">{store.address}</span>}
          </p>
        ) : (
          <p className="mt-1 text-ink/55">還沒有選過門市</p>
        )}
        <p className="mt-1 text-xs text-ink/45">結帳時用 7-11 門市地圖選擇，選過的門市會記在這裡。</p>
      </div>
      <ActionMessage state={state} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "儲存中" : "儲存收件資料"}
      </button>
    </form>
  );
}
