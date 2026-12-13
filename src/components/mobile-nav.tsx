"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActiveNav, type NavItem } from "@/components/motion/nav-links";

// 手機選單：平滑展開，選項依序浮現；換頁時自動收起
export default function MobileNav({ navLinks }: { navLinks: NavItem[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // 換頁時收起（記住打開時所在的頁面，頁面變了就當作關閉）
  const [openedAt, setOpenedAt] = useState(pathname);
  const isOpen = open && openedAt === pathname;

  return (
    <div className="lg:hidden">
      <button
        aria-label={isOpen ? "關閉選單" : "開啟選單"}
        aria-expanded={isOpen}
        onClick={() => {
          setOpenedAt(pathname);
          setOpen(!isOpen);
        }}
        className="m-press relative flex h-9 w-9 flex-col items-center justify-center gap-1.5 text-ink"
      >
        <span className={`h-[1.5px] w-5 bg-current transition-transform duration-300 ${isOpen ? "translate-y-[3.5px] rotate-45" : ""}`} />
        <span className={`h-[1.5px] w-5 bg-current transition-transform duration-300 ${isOpen ? "-translate-y-[3.5px] -rotate-45" : ""}`} />
      </button>

      <div
        data-open={isOpen ? "" : undefined}
        aria-hidden={!isOpen}
        className="m-drawer absolute inset-x-0 top-full border-b border-line bg-white/95 px-6 py-4 shadow-lg shadow-ink/5 backdrop-blur-md"
      >
        <nav className="flex flex-col gap-1 text-sm font-medium">
          {navLinks.map((link, i) => {
            const active = isActiveNav(pathname, link.href);
            return (
              <Link
                key={link.label}
                href={link.href}
                tabIndex={isOpen ? 0 : -1}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`m-drawer-item rounded-lg px-2 py-2.5 transition-colors hover:bg-cream ${active ? "text-ink" : "text-ink/70"}`}
                style={{ "--i": i } as React.CSSProperties}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
