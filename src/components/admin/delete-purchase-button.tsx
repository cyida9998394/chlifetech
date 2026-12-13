"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deletePurchase } from "@/app/admin/purchases/actions";

// 刪除一筆採購記錄（刪除後回到列表）
export default function DeletePurchaseButton({ id, label, redirectTo }: { id: string; label: string; redirectTo?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!window.confirm(`確定要刪除「${label}」這筆採購記錄嗎？刪除後無法復原。`)) return;
    setBusy(true);
    const res = await deletePurchase(id);
    setBusy(false);
    if (!res.ok) {
      window.alert(res.message);
      return;
    }
    if (redirectTo) router.push(redirectTo);
    else router.refresh();
  }

  return (
    <button type="button" onClick={remove} disabled={busy} className="text-sm font-medium text-red-600 hover:text-red-700 disabled:opacity-50">
      {busy ? "刪除中" : "刪除"}
    </button>
  );
}
