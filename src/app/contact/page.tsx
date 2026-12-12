import type { Metadata } from "next";
import Link from "next/link";
import PolicyPage, { Fill } from "@/components/policy-page";
import { FacebookIcon, YoutubeIcon } from "@/components/icons";
import { getSiteInfo } from "@/lib/site-info";

export const metadata: Metadata = {
  title: "聯絡我們｜CH LIFE TECH 承禾生活科技",
  description: "承禾生活科技的客服信箱、電話、服務時間與公司資訊。",
};

const rowClass = "flex flex-col gap-1 py-4 sm:flex-row sm:gap-6";
const dtClass = "w-28 shrink-0 text-sm text-ink/50";
const ddClass = "text-ink";

export default async function ContactPage() {
  const COMPANY = (await getSiteInfo()).company;
  return (
    <PolicyPage eyebrow="CONTACT US" title="聯絡我們" showUpdatedAt={false}>
      <p className="leading-relaxed text-ink/75">
        對商品、訂單或退換貨有任何問題，歡迎透過以下方式與我們聯絡，我們會盡快回覆您。
      </p>

      <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-brand-soft/60 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-bold text-ink">線上留言最快</p>
          <p className="mt-1 text-sm text-ink/60">登入會員後留言，訂單相關問題可以直接附上訂單編號。</p>
        </div>
        <Link
          href="/account/messages"
          className="shrink-0 rounded-full bg-brand-navy px-5 py-2.5 text-center text-sm font-medium text-white transition-colors hover:bg-brand-navy/85"
        >
          前往留言
        </Link>
      </div>

      <dl className="mt-6 divide-y divide-line">
        <div className={rowClass}>
          <dt className={dtClass}>客服信箱</dt>
          <dd className={ddClass}>
            {COMPANY.email ? (
              <a href={`mailto:${COMPANY.email}`} className="text-brand-navy underline underline-offset-4">
                {COMPANY.email}
              </a>
            ) : (
              <Fill value="" />
            )}
          </dd>
        </div>
        <div className={rowClass}>
          <dt className={dtClass}>客服電話</dt>
          <dd className={ddClass}>
            {COMPANY.phone ? (
              <a href={`tel:${COMPANY.phone.replace(/[^\d+]/g, "")}`} className="tabular-nums">
                {COMPANY.phone}
              </a>
            ) : (
              <Fill value="" />
            )}
          </dd>
        </div>
        <div className={rowClass}>
          <dt className={dtClass}>服務時間</dt>
          <dd className={ddClass}>
            <Fill value={COMPANY.serviceHours} />
          </dd>
        </div>
        <div className={rowClass}>
          <dt className={dtClass}>公司名稱</dt>
          <dd className={ddClass}>{COMPANY.name}</dd>
        </div>
        <div className={rowClass}>
          <dt className={dtClass}>統一編號</dt>
          <dd className={`${ddClass} tabular-nums`}>
            <Fill value={COMPANY.taxId} />
          </dd>
        </div>
        <div className={rowClass}>
          <dt className={dtClass}>公司地址</dt>
          <dd className={ddClass}>
            <Fill value={COMPANY.address} />
          </dd>
        </div>
        <div className={rowClass}>
          <dt className={dtClass}>社群</dt>
          <dd className={`${ddClass} flex flex-wrap gap-3`}>
            <a
              href="https://www.facebook.com/profile.php?id=61596746194156"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-brand-navy hover:underline"
            >
              <FacebookIcon className="h-4 w-4" /> Facebook 粉絲專頁
            </a>
            <a
              href="https://www.youtube.com/@%E6%89%BF%E7%A6%BE%E7%94%9F%E6%B4%BB%E7%A7%91%E6%8A%80"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-brand-navy hover:underline"
            >
              <YoutubeIcon className="h-4 w-4" /> YouTube 頻道
            </a>
          </dd>
        </div>
      </dl>

      <p className="mt-6 text-sm text-ink/50">
        購物前請先參考 <Link href="/returns" className="text-brand-navy underline underline-offset-4">退換貨政策</Link> 與{" "}
        <Link href="/privacy" className="text-brand-navy underline underline-offset-4">隱私權政策</Link>。
      </p>
    </PolicyPage>
  );
}
