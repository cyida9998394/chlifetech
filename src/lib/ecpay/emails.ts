import "server-only";
import { connectDB } from "@/lib/db";
import { sendMail } from "@/lib/mailer";
import { BRAND, BRAND_SOFT, NAVY, SIGNATURE_TEXT, SITE_URL, emailLayout, escapeHtml } from "@/lib/email-layout";
import { paymentMethodLabel } from "@/lib/order-options";
import { OrderModel } from "@/models/order";

const money = (n: number) => `NT$${n.toLocaleString()}`;
const MUTED = "#6b7280";

function taipeiTime(d?: Date | null) {
  if (!d) return "";
  return d.toLocaleString("zh-TW", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
}

function box(title: string, lines: [string, string][], note: string) {
  const rows = lines
    .map(
      ([k, v]) =>
        `<tr><td style="padding:4px 0;font-size:13px;color:${MUTED};width:96px">${escapeHtml(k)}</td><td style="padding:4px 0;font-size:16px;font-weight:700;color:${NAVY};letter-spacing:1px">${escapeHtml(v)}</td></tr>`,
    )
    .join("");
  return `<tr><td style="padding:16px 32px 0">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND_SOFT};border-radius:10px;border-left:4px solid ${BRAND}">
      <tr><td style="padding:16px 18px">
        <p style="margin:0 0 8px;font-size:15px;font-weight:700;color:${NAVY}">${escapeHtml(title)}</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>
        <p style="margin:10px 0 0;font-size:13px;line-height:1.7;color:#374151">${escapeHtml(note)}</p>
      </td></tr>
    </table>
  </td></tr>`;
}

function build(heading: string, greeting: string, intro: string, orderNo: string, boxHtml: string, textLines: string[]) {
  const ordersUrl = `${SITE_URL}/account/orders`;
  const rows = `
    <tr><td style="padding:16px 32px 0">
      <h1 style="margin:0 0 20px;font-size:20px;font-weight:700;color:${NAVY};text-align:center;letter-spacing:2px">${escapeHtml(heading)}</h1>
      <p style="margin:0 0 14px;font-size:15px;line-height:1.8">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 14px;font-size:15px;line-height:1.8">${escapeHtml(intro)}</p>
      <p style="margin:0;font-size:13px;color:${MUTED}">訂單編號 <strong style="color:${NAVY};font-size:15px;letter-spacing:1px">${escapeHtml(orderNo)}</strong></p>
    </td></tr>
    ${boxHtml}
    <tr><td align="center" style="padding:24px 32px 0">
      <a href="${ordersUrl}" style="display:inline-block;padding:12px 28px;background:${NAVY};color:#fff;text-decoration:none;border-radius:999px;font-size:14px">查看我的訂單</a>
    </td></tr>`;
  const { html, attachments } = emailLayout(rows);
  const text = [greeting, intro, `訂單編號：${orderNo}`, ...textLines, `查看訂單：${ordersUrl}`, "—", ...SIGNATURE_TEXT].join("\n\n");
  return { html, attachments, text };
}

async function loadOrder(orderId: string) {
  await connectDB();
  return OrderModel.findById(orderId).lean();
}

// ATM 虛擬帳號／超商代碼取號成功：寄繳費資訊
export async function sendPaymentInfoEmail(orderId: string) {
  const o = await loadOrder(orderId);
  if (!o?.email || !o.ecpay) return;
  const e = o.ecpay;
  const name = o.delivery?.recipientName ?? "";
  const deadline = taipeiTime(e.expireAt);
  const isAtm = Boolean(e.vAccount);
  const lines: [string, string][] = isAtm
    ? [
        ["銀行代碼", e.bankCode ?? ""],
        ["轉帳帳號", e.vAccount ?? ""],
        ["應付金額", money(o.total)],
        ["繳費期限", deadline],
      ]
    : [
        ["繳費代碼", e.paymentNo ?? ""],
        ["應付金額", money(o.total)],
        ["繳費期限", deadline],
      ];
  const note = isAtm
    ? "這是您這筆訂單專屬的轉帳帳號，請轉入剛好的金額。付款後系統會自動確認，不需要回報。逾期未付款，訂單會自動取消。"
    : "請到 7-ELEVEN、全家、萊爾富或 OK 超商的多媒體機台，選擇「代碼繳費」並輸入繳費代碼，列印繳費單後到櫃台付款。逾期未付款，訂單會自動取消。";
  const title = isAtm ? "ATM 轉帳資訊" : "超商代碼繳費資訊";
  const mail = build(
    title,
    `親愛的 ${name}，您好：`,
    `您的訂單已成立，請在期限內完成付款，我們確認收款後就會為您出貨。`,
    o.orderNo,
    box(title, lines, note),
    [...lines.map(([k, v]) => `${k}：${v}`), note],
  );
  await sendMail({ to: o.email, subject: `【CH LIFE TECH 承禾生活科技】${title}（訂單編號 ${o.orderNo}）`, ...mail });
}

// 付款成功
export async function sendPaymentReceivedEmail(orderId: string) {
  const o = await loadOrder(orderId);
  if (!o?.email) return;
  const name = o.delivery?.recipientName ?? "";
  const lines: [string, string][] = [
    ["付款方式", paymentMethodLabel(o.paymentMethod)],
    ["付款金額", money(o.total)],
    ["付款時間", taipeiTime(o.paidAt)],
  ];
  const note = "我們會盡快為您出貨，出貨後可以在「我的訂單」查看物流狀態，商品到店時 7-ELEVEN 也會傳簡訊通知您。";
  const mail = build(
    "付款成功通知",
    `親愛的 ${name}，您好：`,
    "我們已經收到您的付款，謝謝您的購買！",
    o.orderNo,
    box("付款完成", lines, note),
    [...lines.map(([k, v]) => `${k}：${v}`), note],
  );
  await sendMail({ to: o.email, subject: `【CH LIFE TECH 承禾生活科技】付款成功通知（訂單編號 ${o.orderNo}）`, ...mail });
}
