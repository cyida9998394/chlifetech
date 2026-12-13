"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { ArticleCategory } from "@/lib/article-categories";

type Card = {
  slug: string;
  title: string;
  excerpt: string;
  coverUrl: string;
  category: string;
  author: string;
  publishedDate: string;
  featured: boolean;
};

// 科技知識文章：分類切換＋搜尋，卡片交錯進場
export default function ArticleList({
  articles,
  categories,
  initialCategory = "",
}: {
  articles: Card[];
  categories: ArticleCategory[];
  // 從科技地圖點進來時，網址會帶 ?cat=robotics
  initialCategory?: string;
}) {
  const [cat, setCat] = useState(categories.some((c) => c.slug === initialCategory) ? initialCategory : "");
  const [q, setQ] = useState("");

  const nameOf = (slug: string) => categories.find((c) => c.slug === slug)?.name ?? "";
  const keyword = q.trim().toLowerCase();
  const shown = useMemo(
    () =>
      articles.filter(
        (a) =>
          (!cat || a.category === cat) &&
          (!keyword || a.title.toLowerCase().includes(keyword) || a.excerpt.toLowerCase().includes(keyword)),
      ),
    [articles, cat, keyword],
  );

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div role="tablist" aria-label="文章分類" className="flex flex-wrap gap-2">
          {[{ slug: "", name: "全部", en: "All" }, ...categories].map((c) => (
            <button
              key={c.slug || "all"}
              type="button"
              role="tab"
              aria-selected={cat === c.slug}
              onClick={() => setCat(c.slug)}
              className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                cat === c.slug
                  ? "border-[#8fd3ff] bg-[#8fd3ff]/15 text-white"
                  : "border-white/15 text-white/60 hover:border-white/35 hover:text-white"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
        <label className="relative block w-full lg:w-72">
          <span className="sr-only">搜尋文章</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜尋文章標題或摘要"
            className="w-full rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm text-white placeholder:text-white/40 outline-none transition-colors focus:border-[#8fd3ff]"
          />
        </label>
      </div>

      {/* key 換了就重新播放進場動畫（分類切換過場） */}
      <div key={cat + "|" + keyword} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.length === 0 && (
          <p className="ft-glass col-span-full rounded-2xl px-6 py-14 text-center text-sm text-white/55">
            {articles.length === 0 ? "研究室的文章正在準備中，敬請期待。" : "找不到符合的文章，換個關鍵字或分類試試。"}
          </p>
        )}
        {shown.map((a, i) => (
          <Link
            key={a.slug}
            href={`/future-tech/${a.slug}`}
            className="ft-stagger ft-glass group flex flex-col overflow-hidden rounded-2xl transition-colors hover:border-[#8fd3ff]/50"
            style={{ "--i": Math.min(i, 8) } as React.CSSProperties}
          >
            <div className="relative aspect-[16/10] overflow-hidden bg-[#0b1d38]">
              {a.coverUrl ? (
                <Image
                  src={a.coverUrl}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
              ) : (
                <div className="ft-grid !opacity-40" />
              )}
              {a.featured && (
                <span className="absolute top-3 left-3 rounded-full bg-[#8fd3ff] px-2.5 py-0.5 text-[11px] font-bold text-[#071427]">精選</span>
              )}
            </div>
            <div className="flex flex-1 flex-col gap-2 p-5">
              <p className="text-xs font-medium tracking-wider text-[#8fd3ff]">{nameOf(a.category)}</p>
              <h3 className="text-lg leading-snug font-bold text-white">{a.title}</h3>
              {a.excerpt && <p className="line-clamp-3 text-sm leading-relaxed text-white/60">{a.excerpt}</p>}
              <p className="mt-auto pt-3 text-xs text-white/40">
                {[a.author, a.publishedDate].filter(Boolean).join("・")}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
