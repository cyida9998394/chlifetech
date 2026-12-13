"use client";

import { useEffect, useRef } from "react";

// Header 外框：往下捲動時加上 data-scrolled，裡面的導覽列（.m-header-bar）變矮、毛玻璃加強
// 外框高度固定，所以頁面內容不會因為 Header 變矮而跳動
export default function HeaderShell({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      if (window.scrollY > 16) el.setAttribute("data-scrolled", "");
      else el.removeAttribute("data-scrolled");
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    // 外框透明、不擋滑鼠；有背景的是裡面的 .m-header-bar
    <header ref={ref} className="pointer-events-none sticky top-0 z-50 h-20">
      {children}
    </header>
  );
}
