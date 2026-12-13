import type { Metadata } from "next";
import { Noto_Sans_TC, Zhi_Mang_Xing } from "next/font/google";
import localFont from "next/font/local";
import { GoogleAnalytics } from "@next/third-parties/google";
import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";
import ImageGuard from "@/components/image-guard";
import BackToTop from "@/components/motion/back-to-top";
import "./globals.css";

const notoSansTC = Noto_Sans_TC({
  variable: "--font-noto-sans-tc",
  subsets: ["latin"],
  weight: ["300", "400", "500", "700", "900"],
});

const zhiMangXing = Zhi_Mang_Xing({
  variable: "--font-hand",
  subsets: ["latin"],
  weight: "400",
});

const kurewaGothic = localFont({
  src: [
    {
      path: "./fonts/KurewaGothicCjkTc-Regular.woff2",
      weight: "400",
    },
    {
      path: "./fonts/KurewaGothicCjkTc-Bold.woff2",
      weight: "700",
    },
  ],
  variable: "--font-kurewa",
});

export const metadata: Metadata = {
  // 分享預覽圖等網址用的網域
  metadataBase: new URL("https://www.chlifetech.com.tw"),
  title: "CH LIFE TECH 承禾生活科技",
  description: "科技，讓生活更美好。用科技，走進每一個日常。",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-Hant"
      className={`${notoSansTC.variable} ${zhiMangXing.variable} ${kurewaGothic.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-ink">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <ImageGuard />
        <BackToTop />
      </body>
      {/* GA4：在 .env.local 與 Vercel 環境變數設定 NEXT_PUBLIC_GA_ID（G-XXXXXXX）後才會載入 */}
      {process.env.NEXT_PUBLIC_GA_ID && (
        <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} />
      )}
    </html>
  );
}
