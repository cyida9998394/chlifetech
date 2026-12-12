import "server-only";
import { createHash, randomInt, timingSafeEqual } from "crypto";
import { BRAND, BRAND_SOFT, NAVY, SIGNATURE_TEXT, emailLayout, escapeHtml } from "@/lib/email-layout";
import { sendMail } from "@/lib/mailer";

export const CODE_TTL_MINUTES = 10;
export const RESEND_COOLDOWN_SECONDS = 60;
export const MAX_ATTEMPTS = 5;

export function generateCode() {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function hashCode(code: string) {
  return createHash("sha256").update(code).digest("hex");
}

export function codeMatches(code: string, codeHash: string) {
  const a = Buffer.from(hashCode(code), "hex");
  const b = Buffer.from(codeHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function codeExpiry() {
  return new Date(Date.now() + CODE_TTL_MINUTES * 60 * 1000);
}

// 驗證碼信件：外框在 email-layout.ts
// intro、notes 可以是多段文字，每段一個 <p>；closing 是署名前的一句話
function codeEmail(
  title: string,
  intro: string | string[],
  code: string,
  { subject, notes, closing }: { subject?: string; notes?: string[]; closing?: string } = {},
) {
  const paragraphs = Array.isArray(intro) ? intro : [intro];
  const noteList = notes ?? [`驗證碼 ${CODE_TTL_MINUTES} 分鐘內有效。如果這不是您本人的操作，請忽略這封信。`];
  const signature = SIGNATURE_TEXT;

  const text = [...paragraphs, `驗證碼：${code}`, ...noteList, ...(closing ? [closing] : []), "—", ...signature].join("\n\n");

  const { html, attachments } = emailLayout(`    <tr><td style="padding:16px 32px 0">
      <h1 style="margin:0 0 20px;font-size:20px;font-weight:700;color:${NAVY};text-align:center;letter-spacing:2px">${title}</h1>
      ${paragraphs.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.8">${p}</p>`).join("\n      ")}
    </td></tr>
    <!-- 驗證碼區塊 -->
    <tr><td style="padding:12px 32px 8px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND_SOFT};border-radius:10px;border-left:4px solid ${BRAND}">
        <tr><td align="center" style="padding:20px 16px">
          <p style="margin:0 0 6px;font-size:13px;color:${BRAND};letter-spacing:2px">您的驗證碼</p>
          <p style="margin:0;font-size:34px;font-weight:700;letter-spacing:10px;color:${NAVY};font-family:'SF Mono',Menlo,Consolas,monospace">${code}</p>
        </td></tr>
      </table>
    </td></tr>
    <tr><td style="padding:16px 32px 0">
      ${noteList.map((n) => `<p style="margin:0 0 10px;font-size:13px;line-height:1.7;color:#6b7280">${n}</p>`).join("\n      ")}
      ${closing ? `<p style="margin:18px 0 0;font-size:15px;line-height:1.8">${closing}</p>` : ""}
    </td></tr>`);

  return {
    subject: subject ?? `${title}｜CH LIFE TECH 承禾生活科技`,
    text,
    html,
    attachments,
  };
}

export async function sendVerificationEmail(email: string, code: string) {
  await sendMail({
    to: email,
    ...codeEmail(
      "會員信箱驗證通知",
      [
        "親愛的會員，您好：",
        "歡迎加入 CH LIFE TECH 承禾生活科技！",
        "感謝您註冊成為我們的會員。為確保您的帳號安全，請於註冊頁面輸入下方驗證碼，完成電子郵件驗證，即可正式啟用您的會員帳號。",
      ],
      code,
      {
        subject: "【CH LIFE TECH 承禾生活科技】會員信箱驗證通知",
        notes: [
          `為保障您的帳號安全，此驗證碼將於 ${CODE_TTL_MINUTES} 分鐘內有效。若驗證碼已失效，請返回官網重新寄送驗證信。`,
          "若您並未註冊本網站會員，請忽略此封郵件，無須進行任何操作。",
        ],
        closing: "感謝您的加入，期待與您一同探索更智慧、更美好的生活。",
      },
    ),
  });
}

export async function sendPasswordResetEmail(email: string, code: string) {
  await sendMail({
    to: email,
    ...codeEmail(
      "會員密碼重設通知",
      [
        "親愛的會員，您好：",
        "我們收到您在 CH LIFE TECH 承禾生活科技重設會員密碼的申請。",
        "請於重設密碼頁面輸入下方驗證碼，即可設定新的密碼。",
      ],
      code,
      {
        subject: "【CH LIFE TECH 承禾生活科技】會員密碼重設通知",
        notes: [
          `為保障您的帳號安全，此驗證碼將於 ${CODE_TTL_MINUTES} 分鐘內有效。若驗證碼已失效，請返回官網重新申請。`,
          "若您並未申請重設密碼，請忽略此封郵件，您的密碼不會有任何變更。",
          "請勿將驗證碼提供給任何人，本公司人員不會向您索取驗證碼。",
        ],
        closing: "感謝您對 CH LIFE TECH 承禾生活科技的支持，祝您有美好的一天。",
      },
    ),
  });
}

// 會員登入後修改密碼，確認目前密碼後寄出
export async function sendPasswordChangeEmail(email: string, code: string) {
  await sendMail({
    to: email,
    ...codeEmail(
      "會員密碼變更驗證通知",
      [
        "親愛的會員，您好：",
        "我們收到您在 CH LIFE TECH 承禾生活科技會員中心變更密碼的申請。",
        "請於修改密碼頁面輸入下方驗證碼，驗證成功後即可設定新的密碼。",
      ],
      code,
      {
        subject: "【CH LIFE TECH 承禾生活科技】會員密碼變更驗證通知",
        notes: [
          `為保障您的帳號安全，此驗證碼將於 ${CODE_TTL_MINUTES} 分鐘內有效。若驗證碼已失效，請返回會員中心重新寄送。`,
          "若您並未申請變更密碼，您的帳號可能遭他人使用，請盡快登入官網修改密碼。",
          "請勿將驗證碼提供給任何人，本公司人員不會向您索取驗證碼。",
        ],
        closing: "感謝您對 CH LIFE TECH 承禾生活科技的支持，祝您有美好的一天。",
      },
    ),
  });
}

// 管理者刪除會員前，確認碼寄到管理者自己的信箱
export async function sendDeleteUserEmail(adminEmail: string, code: string, targetEmail: string) {
  await sendMail({
    to: adminEmail,
    ...codeEmail("刪除會員確認碼", `你正在刪除會員 ${escapeHtml(targetEmail)}，請輸入以下確認碼完成刪除：`, code),
  });
}

// 管理者取消訂單前，驗證碼寄到管理者自己的信箱
export async function sendCancelOrderEmail(adminEmail: string, code: string, orderNo: string) {
  await sendMail({
    to: adminEmail,
    ...codeEmail("取消訂單驗證碼", `你正在取消訂單 ${escapeHtml(orderNo)}，請輸入以下驗證碼完成取消：`, code, {
      subject: `【CH LIFE TECH 承禾生活科技】取消訂單驗證碼（訂單編號 ${orderNo}）`,
      notes: [
        "驗證碼 10 分鐘內有效。取消後庫存會補回去，而且訂單無法再修改。",
        "如果這不是你本人的操作，請不要輸入驗證碼，並盡快修改管理者密碼。",
      ],
    }),
  });
}
