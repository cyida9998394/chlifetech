import type { Metadata } from "next";
import Link from "next/link";
import PolicyPage, { Fill } from "@/components/policy-page";
import { COMPANY } from "@/lib/company";

export const metadata: Metadata = {
  title: "隱私權政策｜CH LIFE TECH 承禾生活科技",
  description: "承禾生活科技官網如何蒐集、使用與保護您的個人資料。",
};

// 隱私權政策（草稿）：依《個人資料保護法》第 8 條的告知事項撰寫，內容對應網站實際蒐集的資料；上線前建議再請專業人士確認
export default function PrivacyPage() {
  return (
    <PolicyPage eyebrow="PRIVACY POLICY" title="隱私權政策">
      <div className="rich-text">
        <p>
          {COMPANY.name}（以下稱「本公司」）非常重視您的隱私。本政策說明您使用本公司官方網站（以下稱「本網站」）時，我們如何蒐集、處理、利用與保護您的個人資料。依《個人資料保護法》規定，告知您以下事項：
        </p>

        <h2>一、我們蒐集哪些資料</h2>
        <ul>
          <li>
            <strong>註冊會員</strong>：姓名、暱稱、電子郵件、手機號碼，以及加密後的密碼（我們無法看到您的密碼原文）。
          </li>
          <li>
            <strong>購物與配送</strong>：收件人姓名、聯絡電話、收件地址或取貨超商門市，以及訂單內容與付款方式。
          </li>
          <li>
            <strong>客服聯絡</strong>：您透過「與我們聯絡」留言或來信時提供的內容。
          </li>
          <li>
            <strong>訂閱電子報</strong>：您的電子郵件。
          </li>
          <li>
            <strong>瀏覽紀錄</strong>：透過 Cookie 與 Google Analytics 自動蒐集的瀏覽頁面、停留時間、裝置與瀏覽器類型、大略地區等統計資料，這些資料不會直接識別您的身分。
          </li>
        </ul>

        <h2>二、蒐集目的</h2>
        <p>我們使用您的個人資料，是為了：</p>
        <ul>
          <li>管理會員帳號、驗證身分與寄送驗證信、密碼重設信。</li>
          <li>處理訂單、安排配送、收款與退換貨。</li>
          <li>回覆您的詢問並提供客服。</li>
          <li>在您同意訂閱的前提下，寄送新品與優惠資訊。</li>
          <li>統計分析網站使用情形，改善網站內容與購物體驗。</li>
        </ul>

        <h2>三、利用期間、地區、對象與方式</h2>
        <ul>
          <li>
            <strong>期間</strong>：會員帳號存續期間，或為完成上述目的所需的期間；依法令（例如商業會計法）需保存的資料，依規定期間保存。
          </li>
          <li>
            <strong>地區</strong>：臺灣，以及下列協力廠商的伺服器所在地區。
          </li>
          <li>
            <strong>對象</strong>：本公司，以及為提供服務而受託處理資料的協力廠商，包括物流業者、網站主機服務（Vercel）、雲端資料庫（MongoDB Atlas）、電子郵件寄送服務（Google Gmail）與網站分析服務（Google Analytics）；未來開放線上付款時，也包括金流服務業者。
          </li>
          <li>
            <strong>方式</strong>：以電子或書面方式，在上述目的範圍內合理利用。
          </li>
        </ul>

        <h2>四、我們不會出售您的資料</h2>
        <p>
          本公司不會將您的個人資料出售、交換或出租給其他人。除了前述協力廠商為完成服務所需，或依法令規定、司法或行政機關依法要求之外，不會提供給第三人。
        </p>

        <h2>五、Cookie 與 Google Analytics</h2>
        <p>
          本網站使用 Cookie 維持您的登入狀態，並使用 Google Analytics 了解網站的瀏覽情形。您可以在瀏覽器設定中拒絕 Cookie，但可能導致無法登入或部分功能無法使用。若不希望被 Google Analytics 記錄，可以安裝{" "}
          <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer">
            Google Analytics 停用瀏覽器外掛程式
          </a>
          。
        </p>

        <h2>六、資料安全</h2>
        <p>
          本網站全站使用 HTTPS 加密傳輸，會員密碼以不可逆的方式加密儲存，並只有經授權的人員可以存取個人資料。我們會持續採取合理的安全措施保護您的資料。
        </p>

        <h2>七、您的權利</h2>
        <p>依《個人資料保護法》第 3 條，您可以就您的個人資料向本公司行使下列權利：</p>
        <ul>
          <li>查詢或請求閱覽。</li>
          <li>請求製給複製本。</li>
          <li>請求補充或更正。</li>
          <li>請求停止蒐集、處理或利用。</li>
          <li>請求刪除。</li>
        </ul>
        <p>
          您可以在 <Link href="/account">會員中心</Link> 自行修改會員資料與收件資料，或透過 <Link href="/contact">聯絡我們</Link> 提出申請。若您選擇不提供或請求刪除必要的資料，可能無法完成註冊、下單或配送。
        </p>

        <h2>八、取消訂閱電子報</h2>
        <p>
          如果不想再收到電子報，請寄信到客服信箱 <Fill value={COMPANY.email} /> 告訴我們，我們會盡快為您取消。
        </p>

        <h2>九、外部連結</h2>
        <p>
          本網站可能連結到蝦皮、Facebook、YouTube 等其他網站，這些網站的隱私權保護依各網站自己的政策，不適用本政策。
        </p>

        <h2>十、政策修訂</h2>
        <p>本公司可能因法令或服務調整修訂本政策，修訂後會公告在本頁面，並更新下方的「最後更新」日期。</p>

        <h2>十一、聯絡我們</h2>
        <p>
          對本政策或您的個人資料有任何疑問，請寄信到 <Fill value={COMPANY.email} />，或到 <Link href="/contact">聯絡我們</Link> 頁面查看其他聯絡方式。
        </p>
      </div>
    </PolicyPage>
  );
}
