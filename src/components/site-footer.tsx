import Link from "next/link";
import Logo from "@/components/logo";
import { FacebookIcon, YoutubeIcon } from "@/components/icons";
import { POLICY_PAGES } from "@/lib/company";

// 社群連結：換成官方粉專與 YouTube 頻道的實際網址
const socialLinks = [
  { label: "Facebook 粉絲專頁", href: "https://www.facebook.com/profile.php?id=61596746194156", Icon: FacebookIcon },
  { label: "YouTube 頻道", href: "https://www.youtube.com/@%E6%89%BF%E7%A6%BE%E7%94%9F%E6%B4%BB%E7%A7%91%E6%8A%80", Icon: YoutubeIcon },
];

const footerLinks = [
  { label: "首頁", href: "/" },
  // 加上 / 開頭，在其他頁面點也會回到首頁對應的段落
  { label: "關於我們", href: "/#about" },
  { label: "產品選物", href: "/#products" },
  { label: "訂閱我們", href: "/#subscribe" },
];

export default function SiteFooter() {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-6 py-10 lg:flex-row lg:items-center lg:justify-between lg:px-10">
        <Logo variant="light" />

        <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/70">
          {footerLinks.map((link) => (
            <Link key={link.label} href={link.href} className="transition-colors hover:text-white">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex flex-col items-start gap-4 lg:items-end">
          <div className="flex items-center gap-3">
            {socialLinks.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                title={label}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 text-white/80 transition-colors hover:border-white hover:text-white"
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
          <nav aria-label="政策與聯絡" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/60">
            {POLICY_PAGES.map((page) => (
              <Link key={page.href} href={page.href} className="transition-colors hover:text-white">
                {page.label}
              </Link>
            ))}
          </nav>
          <p className="text-xs text-white/50">
            © 2026 承禾生活科技 All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
