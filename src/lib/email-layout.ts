import "server-only";
import { EMAIL_LOGO_JPG_BASE64 } from "@/lib/email-logo";

// 所有系統信共用的外框：頂部漸層線、Logo、署名、底部標語
// 信件用 table 排版、樣式全部寫在 style 裡，Gmail / Outlook / 手機 App 才會顯示一致

export const SITE_URL = "https://www.chlifetech.com.tw";
const LOGO_CID = "ch-logo";

// 品牌色，跟 globals.css 的 ink / brand-navy / brand / brand-soft 一致
export const INK = "#1c2331";
export const NAVY = "#1f3a63";
export const BRAND = "#3a78ad";
export const BRAND_SOFT = "#e6eef7";

export const SIGNATURE_TEXT = ["CH LIFE TECH｜承禾生活科技有限公司", "讓科技融入生活，讓每一天更加美好。", `官方網站：${SITE_URL}`];

export function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

// rows：放在 Logo 和署名之間的 <tr> 內容
export function emailLayout(rows: string) {
  const html = `<!doctype html>
<html lang="zh-Hant">
<body style="margin:0;padding:0;background:#eef0f4">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef0f4">
<tr><td align="center" style="padding:32px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;font-family:'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif;color:${INK}">
    <!-- 頂部漸層線：呼應 Logo 的藍色弧線 -->
    <tr><td style="height:6px;line-height:6px;font-size:0;background:${NAVY};background-image:linear-gradient(90deg,${NAVY},${BRAND},#7fb3e0)">&nbsp;</td></tr>
    <tr><td align="center" style="padding:32px 32px 8px">
      <img src="cid:${LOGO_CID}" width="200" alt="CH LIFE TECH 承禾生活科技" style="display:block;width:200px;max-width:100%;height:auto;border:0">
    </td></tr>
${rows}
    <!-- 署名：分隔線樣式取自 Logo 的「— CH Life Tech —」 -->
    <tr><td align="center" style="padding:28px 32px 8px">
      <table role="presentation" cellpadding="0" cellspacing="0"><tr>
        <td width="40" style="width:40px;vertical-align:middle"><div style="height:1px;line-height:1px;font-size:0;background:${NAVY}">&nbsp;</div></td>
        <td style="padding:0 12px;font-size:13px;line-height:20px;font-weight:700;letter-spacing:3px;color:${NAVY};vertical-align:middle">CH LIFE TECH</td>
        <td width="40" style="width:40px;vertical-align:middle"><div style="height:1px;line-height:1px;font-size:0;background:${NAVY}">&nbsp;</div></td>
      </tr></table>
      <p style="margin:10px 0 4px;font-size:14px;font-weight:700">承禾生活科技有限公司</p>
      <p style="margin:0 0 20px;font-size:13px;color:#6b7280">讓科技融入生活，讓每一天更加美好。</p>
      <a href="${SITE_URL}" style="display:inline-block;padding:10px 28px;background:${NAVY};color:#ffffff;text-decoration:none;border-radius:999px;font-size:14px;letter-spacing:1px">前往官方網站</a>
      <p style="margin:10px 0 0;font-size:12px"><a href="${SITE_URL}" style="color:${BRAND};text-decoration:none">${SITE_URL.replace("https://", "")}</a></p>
    </td></tr>
    <!-- 底部品牌標語 -->
    <tr><td style="height:24px;font-size:0">&nbsp;</td></tr>
    <tr><td align="center" style="padding:16px;background:${NAVY};font-size:12px;letter-spacing:4px;color:#c9d8ea">創新 · 科技 · 品質 · 生活</td></tr>
  </table>
  <p style="margin:16px 0 0;font-size:11px;color:#9ca3af;font-family:sans-serif">此信件由系統自動發送，請勿直接回覆。</p>
</td></tr>
</table>
</body>
</html>`;
  return {
    html,
    attachments: [{ filename: "ch-logo.jpg", content: Buffer.from(EMAIL_LOGO_JPG_BASE64, "base64"), cid: LOGO_CID }],
  };
}
