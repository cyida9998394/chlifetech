"use client";

import { useState } from "react";

// 前台公開的投稿卡片：太長的先收起，按「看完整故事」展開（純文字顯示，不解析 HTML）
export default function PublicStoryCard({ no, industry, date, content }: { no: string; industry: string; date: string; content: string }) {
  const [open, setOpen] = useState(false);
  const long = content.length > 180;
  return (
    <article className="flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.04] p-5 transition-colors hover:border-yellow-400/40">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="font-mono font-semibold text-yellow-300">{no}</span>
        <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-white/60">{industry}</span>
      </div>
      <p className={`mt-3 flex-1 whitespace-pre-line text-[15px] leading-relaxed text-white/85 ${long && !open ? "line-clamp-5" : ""}`}>{content}</p>
      <div className="mt-4 flex items-center justify-between text-xs text-white/40">
        <span>{date}</span>
        {long && (
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="font-medium text-yellow-300 hover:underline">
            {open ? "收起" : "看完整故事"}
          </button>
        )}
      </div>
    </article>
  );
}
