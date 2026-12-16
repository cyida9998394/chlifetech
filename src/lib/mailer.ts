import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

const SENDER_NAME = "CH LIFE TECH 承禾生活科技";

let transporter: Transporter | null = null;

// 用 Gmail 的「應用程式密碼」寄信，帳密設定在 .env.local
function getTransporter() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) return null;
  transporter ??= nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
  return transporter;
}

export async function sendMail({ to, subject, text, html, attachments }: {
  to: string;
  subject: string;
  text: string;
  html: string;
  // 內嵌圖片（例如 Logo）：HTML 裡用 <img src="cid:xxx"> 對應 attachments 的 cid
  attachments?: { filename: string; content: Buffer; cid: string }[];
}) {
  // 測試用的保留網域（example.com 等）不會真的寄出，只寫在紀錄裡（避免退信）
  if (/@example\.(com|net|org)$|\.(test|invalid)$/i.test(to.trim())) {
    console.warn(`[測試信箱，不寄出] 寄給 ${to}：${subject}`);
    return;
  }
  const mailer = getTransporter();
  if (!mailer) {
    // 還沒設定 Gmail（開發中或線上暫時）：不報錯，信件內容改寫在紀錄裡（本機是終端機、線上是 Vercel 的 Logs）
    // 設定好 GMAIL_USER 和 GMAIL_APP_PASSWORD 之後就會真的寄出
    console.warn(`[未設定 Gmail，信件改寫在紀錄] 寄給 ${to}：${subject}\n${text}`);
    return;
  }

  await mailer.sendMail({
    from: `"${SENDER_NAME}" <${process.env.GMAIL_USER}>`,
    to,
    subject,
    text,
    html,
    attachments,
  });
}
