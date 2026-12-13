"use client";

import { useEffect, useRef } from "react";

export type TimelineItem = { year: string; title: string; text: string };

// 科技發展時間軸：每一個節點捲到畫面中間時點亮
export default function Timeline({ items }: { items: TimelineItem[] }) {
  const ref = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = ref.current;
    if (!list) return;
    const nodes = Array.from(list.querySelectorAll<HTMLElement>("[data-ft-step]"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      nodes.forEach((n) => n.classList.add("ft-lit"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("ft-lit");
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -35% 0px", threshold: 0.2 },
    );
    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, []);

  return (
    <ol ref={ref} className="relative mx-auto max-w-3xl">
      {/* 中間的光軸 */}
      <span aria-hidden className="absolute top-2 bottom-2 left-[19px] w-px bg-gradient-to-b from-[#8fd3ff]/60 via-[#3a78ad]/40 to-transparent sm:left-1/2" />
      {items.map((item, i) => (
        <li
          key={item.year + item.title}
          data-ft-step
          className={`relative mb-10 flex items-start gap-6 pl-12 sm:w-1/2 sm:pl-0 ${i % 2 === 0 ? "sm:pr-12 sm:text-right" : "sm:ml-auto sm:pl-12"}`}
        >
          <span
            aria-hidden
            className={`ft-timeline-dot absolute top-1.5 left-3 h-4 w-4 rounded-full border-2 border-[#8fd3ff]/60 bg-[#0b1d38] ${
              i % 2 === 0 ? "sm:right-[-8px] sm:left-auto" : "sm:left-[-8px]"
            }`}
          />
          <div className="ft-timeline-card ft-glass w-full rounded-2xl p-5">
            <p className="text-xs font-semibold tracking-[0.3em] text-[#8fd3ff]">{item.year}</p>
            <p className="mt-1.5 text-base font-bold text-white">{item.title}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-white/65">{item.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
