"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteStory } from "@/app/admin/stories/actions";

// 刪除投稿：要輸入投稿編號確認（二次確認），避免誤刪
export default function DeleteStoryButton({ id, no, redirectTo }: { id: string; no: string; redirectTo?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!window.confirm(`確定要刪除投稿 ${no} 嗎？刪除後無法復原。`)) return;
    const typed = window.prompt(`再次確認：請輸入投稿編號 ${no.replace("#", "")} 來刪除`);
    if (typed === null) return;
    if (typed.trim().replace("#", "") !== no.replace("#", "")) {
      window.alert("編號不符，沒有刪除。");
      return;
    }
    setBusy(true);
    const res = await deleteStory(id);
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
