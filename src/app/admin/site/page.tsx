import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { getPolicy, getSiteInfo } from "@/lib/site-info";
import { POLICY_KINDS } from "@/lib/policy-defaults";
import SiteInfoForm from "@/components/admin/site-info-form";
import PolicyEditor from "@/components/admin/policy-editor";
import { PageTitle } from "@/components/admin/ui";
import ShopStatusForm from "@/components/admin/shop-status-form";
import { getShopStatus } from "@/lib/shop-status";

const TABS = [
  { value: "info", label: "公司與聯絡資料" },
  ...POLICY_KINDS.map((k) => ({ value: k.value, label: k.label })),
];

// 後台：網站資訊（公司與聯絡資料、匯款帳號、門市自取、退換貨政策、隱私權政策）
export default async function AdminSitePage({ searchParams }: PageProps<"/admin/site">) {
  await requireAdminPage();
  const params = await searchParams;
  const tab = TABS.find((t) => t.value === params.tab)?.value ?? "info";
  const kind = POLICY_KINDS.find((k) => k.value === tab);

  return (
    <>
      <PageTitle title="網站資訊" desc="聯絡資料、匯款帳號、門市自取和政策內容都在這裡修改，儲存後前台馬上更新。" />
      <nav className="mb-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.value}
            href={t.value === "info" ? "/admin/site" : `/admin/site?tab=${t.value}`}
            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
              tab === t.value ? "border-ink bg-ink text-white" : "border-line bg-white text-ink/60 hover:text-ink"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {kind ? (
        <PolicyEditorSection kind={kind.value} label={kind.label} href={kind.href} />
      ) : (
        <>
          <ShopStatusForm initial={await getShopStatus()} />
          <SiteInfoForm initial={await getSiteInfo()} />
        </>
      )}
    </>
  );
}

async function PolicyEditorSection({ kind, label, href }: { kind: (typeof POLICY_KINDS)[number]["value"]; label: string; href: string }) {
  const policy = await getPolicy(kind);
  return (
    <PolicyEditor
      kind={kind}
      label={label}
      href={href}
      initialHtml={policy.html}
      custom={policy.custom}
      updatedLabel={policy.updatedLabel}
    />
  );
}
