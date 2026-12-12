import type { Metadata } from "next";
import PolicyPage from "@/components/policy-page";
import { getPolicy, getSiteInfo, renderPolicy } from "@/lib/site-info";

export const metadata: Metadata = {
  title: "退換貨政策｜CH LIFE TECH 承禾生活科技",
  description: "承禾生活科技官網的七天猶豫期、退貨流程、換貨與退款說明。",
};

// 退換貨政策：內容在後台「網站資訊」修改，沒改過時顯示預設內容（policy-defaults.ts）
export default async function ReturnsPage() {
  const [info, policy] = await Promise.all([getSiteInfo(), getPolicy("returns")]);
  return (
    <PolicyPage eyebrow="RETURNS & REFUNDS" title="退換貨政策" updatedLabel={policy.updatedLabel}>
      <div className="rich-text" dangerouslySetInnerHTML={{ __html: renderPolicy(policy.html, info) }} />
    </PolicyPage>
  );
}
