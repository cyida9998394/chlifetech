"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { label: string; href: string };

// 這個連結是不是目前所在的頁面：「首頁」只有在首頁才算，「未來科技」包含底下的文章頁；
// 「/#about」這種首頁段落連結不算（避免首頁同時亮好幾個）
export function isActiveNav(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href.includes("#")) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

// 電腦版導覽列：Hover 時底線從中間延伸，目前所在的頁面底線常駐
export default function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav className="hidden items-center gap-8 text-sm font-medium text-ink/70 lg:flex">
      {items.map((link) => {
        const active = isActiveNav(pathname, link.href);
        return (
          <Link
            key={link.label}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`m-navlink pb-1 transition-colors hover:text-ink ${active ? "text-ink" : ""}`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
