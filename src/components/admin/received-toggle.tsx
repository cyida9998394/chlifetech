"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { setReceived } from "@/app/admin/purchases/actions";

// 採購列表的「已進貨」勾選：勾了記下今天為進貨日期，取消勾選改回待進貨（要改日期請到編輯頁）
export default function ReceivedToggle({ id, receivedDate, today }: { id: string; receivedDate: string; today: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const received = Boolean(receivedDate);

  async function toggle() {
    if (received && !window.confirm("要改回「待進貨」嗎？進貨日期會被清除。")) return;
    setBusy(true);
    const res = await setReceived(id, received ? "" : today);
    setBusy(false);
    if (!res.ok) window.alert(res.message);
    router.refresh();
  }

  return (
    <label className={`inline-flex cursor-pointer flex-col items-center gap-0.5 ${busy ? "opacity-50" : ""}`}>
      <span className="flex items-center gap-1.5">
        <input type="checkbox" checked={received} onChange={toggle} disabled={busy} className="h-4 w-4 accent-green-700" />
        <span className={`text-xs font-medium ${received ? "text-green-700" : "text-amber-700"}`}>{received ? "已進貨" : "待進貨"}</span>
      </span>
      {received && <span className="text-[11px] tabular-nums text-ink/50">{receivedDate}</span>}
    </label>
  );
}
