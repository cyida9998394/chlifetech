"use client";

import { useState } from "react";
import { saveArticleCategories } from "@/app/admin/articles/actions";
import type { ArticleCategory } from "@/lib/article-categories";

const inputClass = "rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand";
type Row = ArticleCategory & { key: number };
let nextKey = 1;

// 後台：文章分類管理（改名、新增、刪除、調整順序）；還有文章在用的分類不能刪
export default function ArticleCategoryEditor({ initial, counts }: { initial: ArticleCategory[]; counts: Record<string, number> }) {
  const [rows, setRows] = useState<Row[]>(() => initial.map((c) => ({ ...c, key: nextKey++ })));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function patch(key: number, values: Partial<ArticleCategory>) {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...values } : r)));
  }
  function move(key: number, delta: -1 | 1) {
    setRows((prev) => {
      const i = prev.findIndex((r) => r.key === key);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  async function save() {
    setBusy(true);
    setMessage(null);
    const res = await saveArticleCategories(rows.map(({ slug, name, en }) => ({ slug, name, en })));
    setBusy(false);
    setMessage({ ok: res.ok, text: res.message });
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-6">
      <div className="hidden grid-cols-[1fr_1fr_1fr_120px] gap-2 px-1 text-xs text-ink/50 sm:grid">
        <span>中文名稱</span>
        <span>英文名稱</span>
        <span>代稱（網址用）</span>
        <span />
      </div>
      {rows.map((r, i) => (
        <div key={r.key} className="grid gap-2 rounded-xl bg-cream/50 p-2 sm:grid-cols-[1fr_1fr_1fr_120px] sm:items-center sm:bg-transparent sm:p-0">
          <input value={r.name} onChange={(e) => patch(r.key, { name: e.target.value })} maxLength={20} placeholder="機器人科技" aria-label="中文名稱" className={inputClass} />
          <input value={r.en} onChange={(e) => patch(r.key, { en: e.target.value })} maxLength={40} placeholder="Robotics" aria-label="英文名稱" className={inputClass} />
          <input
            value={r.slug}
            onChange={(e) => patch(r.key, { slug: e.target.value.toLowerCase() })}
            placeholder="robotics"
            aria-label="代稱"
            disabled={(counts[r.slug] ?? 0) > 0 && initial.some((c) => c.slug === r.slug)}
            title={(counts[r.slug] ?? 0) > 0 ? "已經有文章用這個分類，代稱不能改" : undefined}
            className={`${inputClass} disabled:bg-mist disabled:text-ink/50`}
          />
          <div className="flex items-center justify-end gap-1 text-xs text-ink/50">
            <span className="mr-auto sm:mr-1">{counts[r.slug] ?? 0} 篇</span>
            <button type="button" onClick={() => move(r.key, -1)} disabled={i === 0} aria-label="往上移" className="px-1.5 disabled:opacity-25">
              ↑
            </button>
            <button type="button" onClick={() => move(r.key, 1)} disabled={i === rows.length - 1} aria-label="往下移" className="px-1.5 disabled:opacity-25">
              ↓
            </button>
            <button
              type="button"
              onClick={() => setRows((prev) => prev.filter((x) => x.key !== r.key))}
              disabled={(counts[r.slug] ?? 0) > 0}
              title={(counts[r.slug] ?? 0) > 0 ? "還有文章在用，不能刪除" : "刪除這個分類"}
              aria-label="刪除"
              className="px-1.5 hover:text-red-600 disabled:opacity-25"
            >
              ✕
            </button>
          </div>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => setRows((prev) => [...prev, { key: nextKey++, slug: "", name: "", en: "" }])}
          className="rounded-full border border-brand-navy px-4 py-1.5 text-xs font-medium text-brand-navy transition-colors hover:bg-brand-navy hover:text-white"
        >
          ＋ 新增分類
        </button>
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="rounded-full bg-brand-navy px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-navy/85 disabled:opacity-60"
        >
          {busy ? "儲存中⋯" : "儲存分類"}
        </button>
        {message && <span className={`text-sm ${message.ok ? "text-green-700" : "text-red-600"}`}>{message.text}</span>}
      </div>
    </div>
  );
}
