import Link from "next/link";
import Logo from "@/components/logo";
import MobileNav from "@/components/mobile-nav";
import AuthStatus from "@/components/auth-status";
import HeaderShell from "@/components/motion/header-shell";
import NavLinks, { type NavItem } from "@/components/motion/nav-links";

const navLinks: NavItem[] = [
  { label: "首頁", href: "/" },
  // 加上 / 開頭：在產品頁等其他頁面點，也會回到首頁的對應段落
  { label: "關於我們", href: "/#about" },
  { label: "產品選物", href: "/#products" },
  { label: "訂閱我們", href: "/#subscribe" },
  { label: "未來科技", href: "/future-tech" },
];

// Header：往下捲動時導覽列變矮、毛玻璃加強（外框高度固定，內容不會跳動）
export default function SiteHeader() {
  return (
    <HeaderShell>
      <div className="m-header-bar pointer-events-auto border-b border-line bg-white/95 backdrop-blur-md">
        <div className="relative mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-10">
          <Link href="/" className="m-header-logo">
            <Logo />
          </Link>

          <NavLinks items={navLinks} />

          <div className="flex items-center gap-2 sm:gap-3">
            <AuthStatus />
            <MobileNav navLinks={navLinks} />
          </div>
        </div>
      </div>
    </HeaderShell>
  );
}
