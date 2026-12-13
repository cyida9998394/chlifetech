"use client";

import { useEffect, useRef } from "react";

type Props = {
  children: React.ReactNode;
  className?: string;
  // 進場延遲（毫秒），配合 .m-in / .m-lines 的 --m-delay
  delay?: number;
  as?: "div" | "section" | "li" | "span";
  style?: React.CSSProperties;
  id?: string;
};

// 進入畫面時加上 data-shown（只加一次，播放進場動畫），
// 並持續更新 data-inview（離開畫面時 = "false"，裡面的持續動畫會暫停，節省效能）
export default function InView({ children, className = "", delay = 0, as: Tag = "div", style, id }: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.setAttribute("data-shown", "");
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        el.setAttribute("data-inview", entry.isIntersecting ? "true" : "false");
        if (entry.isIntersecting) el.setAttribute("data-shown", "");
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref as React.Ref<never>}
      id={id}
      className={className}
      style={{ ...style, "--m-delay": `${delay}ms` } as React.CSSProperties}
    >
      {children}
    </Tag>
  );
}
