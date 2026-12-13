import Image from "next/image";
import TabNav from "@/components/tab-nav";
import { POLICY_PAGES, POLICY_UPDATED_AT } from "@/lib/company";

export { default as Fill } from "@/components/fill";

// 退換貨政策、隱私權政策、聯絡我們共用的版面：上方標題區＋三個頁面的切換分頁
export default function PolicyPage({
  eyebrow,
  title,
  showUpdatedAt = true,
  updatedLabel = POLICY_UPDATED_AT,
  children,
}: {
  eyebrow: string;
  title: string;
  showUpdatedAt?: boolean;
  // 最後更新日期（後台改過政策時是儲存的日期）
  updatedLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-[calc(100vh-5rem)] bg-cream/60">
      <div className="relative overflow-hidden border-b border-line bg-white">
        <Image src="/about-bg.webp" alt="" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-white/80 via-white/40 to-transparent" />
        <div className="m-stagger-children relative mx-auto max-w-4xl px-6 pt-10 lg:px-10">
          <div className="flex items-center gap-3">
            <span className="h-px w-10 bg-ink/30" />
            <p className="text-xs font-medium tracking-[0.3em] text-ink/40">{eyebrow}</p>
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-wider text-ink sm:text-4xl">{title}</h1>
          <div className="mt-6">
            <TabNav tabs={POLICY_PAGES} />
          </div>
        </div>
      </div>
      <div className="m-stagger-children mx-auto max-w-4xl px-6 py-10 lg:px-10">
        <div className="rounded-2xl border border-line bg-white px-6 py-8 sm:px-10 sm:py-10">
          {children}
          {showUpdatedAt && (
            <p className="mt-10 border-t border-line pt-5 text-xs text-ink/45">最後更新：{updatedLabel}</p>
          )}
        </div>
      </div>
    </div>
  );
}
