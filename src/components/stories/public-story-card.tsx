"use client";

import { useState } from "react";

// 前台公開的投稿卡片：太長的先收起，按「看完整故事」展開（純文字顯示，不解析 HTML）
// 有影片連結時，整張卡片點下去會開啟 YouTube 影片
export default function PublicStoryCard({
  no,
  industry,
  date,
  content,
  youtubeUrl = "",
  episode = "",
}: {
  no: string;
  industry: string;
  date: string;
  content: string;
  youtubeUrl?: string;
  episode?: string;
}) {
  const [open, setOpen] = useState(false);
  const long = content.length > 180;
  const video = Boolean(youtubeUrl);
  return (
    <article
      className={`relative flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.04] p-5 transition-colors hover:border-yellow-400/40 ${
        video ? "group cursor-pointer hover:bg-white/[0.07]" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="font-mono font-semibold text-yellow-300">{no}</span>
        <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-white/60">{industry}</span>
      </div>
      <p className={`mt-3 flex-1 whitespace-pre-line text-[15px] leading-relaxed text-white/85 ${long && !open ? "line-clamp-5" : ""}`}>{content}</p>
      <div className="mt-4 flex items-center justify-between gap-3 text-xs text-white/40">
        <span>{date}</span>
        {long && (
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            className="relative z-10 font-medium text-yellow-300 hover:underline"
          >
            {open ? "收起" : "看完整故事"}
          </button>
        )}
      </div>
      {video && (
        <a
          href={youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-red-600 px-4 py-2 text-sm font-bold text-white transition-colors after:absolute after:inset-0 after:rounded-2xl after:content-[''] group-hover:bg-red-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-300"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
            <path d="M8 5v14l11-7z" />
          </svg>
          {episode ? `觀看影片・${episode}` : "觀看這則故事的影片"}
        </a>
      )}
    </article>
  );
}
