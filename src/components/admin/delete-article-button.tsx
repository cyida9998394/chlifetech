"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteArticle } from "@/app/admin/articles/actions";

// 刪除文章（想暫時不公開的話，建議改成「已下架」）
export default function DeleteArticleButton({ id, title, redirectTo }: { id: string; title: string; redirectTo?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!window.confirm(`確定要刪除「${title}」嗎？刪除後無法復原。只是暫時不公開的話，可以改成「已下架」。`)) return;
    setBusy(true);
    const res = await deleteArticle(id);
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
