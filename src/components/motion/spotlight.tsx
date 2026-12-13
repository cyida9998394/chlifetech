"use client";

import { useRef } from "react";

// 滑鼠位置光源：在區域裡移動時，一團柔光跟著滑鼠（.m-spot；手機用 CSS 隱藏）
// 區域本身要有 position: relative 和圓角，光層才會貼齊
export default function SpotlightArea({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--sx", `${e.clientX - r.left}px`);
    el.style.setProperty("--sy", `${e.clientY - r.top}px`);
  }

  return (
    <div ref={ref} onMouseMove={onMove} className={className}>
      {children}
      <span aria-hidden className="m-spot" />
    </div>
  );
}
