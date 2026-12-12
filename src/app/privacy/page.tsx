import type { Metadata } from "next";
import PolicyPage from "@/components/policy-page";
import { getPolicy, getSiteInfo, renderPolicy } from "@/lib/site-info";

export const metadata: Metadata = {
  title: "隱私權政策｜CH LIFE TECH 承禾生活科技",
  description: "承禾生活科技官網如何蒐集、使用與保護您的個人資料。",
};

// 隱私權政策：內容在後台「網站資訊」修改，沒改過時顯示預設內容（policy-defaults.ts）
export default async function PrivacyPage() {
  const [info, policy] = await Promise.all([getSiteInfo(), getPolicy("privacy")]);
  return (
    <PolicyPage eyebrow="PRIVACY POLICY" title="隱私權政策" updatedLabel={policy.updatedLabel}>
      <div className="rich-text" dangerouslySetInnerHTML={{ __html: renderPolicy(policy.html, info) }} />
    </PolicyPage>
  );
}
