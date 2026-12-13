import Link from "next/link";
import Logo from "@/components/logo";
import MobileNav from "@/components/mobile-nav";
import AuthStatus from "@/components/auth-status";

const navLinks = [
  { label: "首頁", href: "/", active: true },
  // 加上 / 開頭：在產品頁等其他頁面點，也會回到首頁的對應段落
  { label: "關於我們", href: "/#about" },
  { label: "產品選物", href: "/#products" },
  { label: "訂閱我們", href: "/#subscribe" },
  { label: "未來科技", href: "/future-tech" },
];

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white/95 backdrop-blur">
      <div className="relative mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-10">
        <Link href="/">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-8 text-sm font-medium text-ink/80 lg:flex">
          {navLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className={`relative pb-1 transition-colors hover:text-ink ${
                link.active ? "text-ink" : ""
              }`}
            >
              {link.label}
              {link.active && (
                <span className="absolute -bottom-[1px] left-0 h-[2px] w-full bg-ink" />
              )}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <AuthStatus />
          <MobileNav navLinks={navLinks} />
        </div>
      </div>
    </header>
  );
}
