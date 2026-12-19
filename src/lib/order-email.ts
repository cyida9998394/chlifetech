import "server-only";
import { getSiteInfo } from "@/lib/site-info";
import type { SiteInfo } from "@/lib/site-info-types";
import { deliveryLabel } from "@/lib/delivery";
import { BRAND, BRAND_SOFT, NAVY, SIGNATURE_TEXT, SITE_URL, emailLayout, escapeHtml } from "@/lib/email-layout";
import { sendMail } from "@/lib/mailer";
import { specLabel } from "@/lib/product-options";
import { PREFERRED_DATE_NOTICE, cvsBrandLabel, isEcpayPayment, paymentMethodLabel, preferredTimeLabel } from "@/lib/order-options";

export type OrderEmailData = {
  orderNo: string;
  email: string;
  createdAt: Date;
  items: {
    name: string;
    variantName: string;
    customColor: string;
    imageUrl: string;
    price: number;
    quantity: number;
    note: string;
    options: string;
  }[];
  subtotal: number;
  shippingFee: number;
  total: number;
  paymentMethod: string;
  delivery: {
    method: string;
    recipientName: string;
    phone: string;
    address: string;
    cvsBrand: string;
    cvsStore: string;
    preferredDate: string;
    preferredTime: string;
  };
  note: string;
};

const money = (n: number) => `NT$${n.toLocaleString()}`;
const MUTED = "#6b7280";
const INK_SOFT = "#374151";

function formatDate(d: Date) {
  return d.toLocaleDateString("zh-TW", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit" });
}

// 圖片網址可能是站內路徑（/api/product-images/...），信件裡要換成完整網址
function absoluteUrl(url: string) {
  if (!url) return "";
  return url.startsWith("https://") ? url : `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

function optionText(item: OrderEmailData["items"][number]) {
  if (item.customColor) return `自訂 ${item.customColor.toUpperCase()}`;
  return [item.variantName, item.options].filter(Boolean).join("・");
}

// 希望到貨：「2026-12-16 13 點前」，都沒指定回傳空字串
function preferredText(d: OrderEmailData["delivery"]) {
  return [d.preferredDate, preferredTimeLabel(d.preferredTime)].filter(Boolean).join(" ");
}

function deliveryText(d: OrderEmailData["delivery"], PICKUP_STORE: SiteInfo["pickup"]) {
  if (d.method === "cvs") return `${deliveryLabel(d.method)}（${cvsBrandLabel(d.cvsBrand)} ${d.cvsStore}${d.cvsBrand === "711" ? "門市" : ""}）`;
  if (d.method === "pickup") return `${deliveryLabel(d.method)}${PICKUP_STORE.address ? `（${PICKUP_STORE.address}）` : ""}`;
  return `${deliveryLabel(d.method)}（${d.address}）`;
}

// 匯款帳號四個欄位都填好，才把帳號寫進信裡；否則請客人到官網查看
function bankReady(BANK_ACCOUNT: SiteInfo["bank"]) {
  return Boolean(BANK_ACCOUNT.bankName && BANK_ACCOUNT.bankCode && BANK_ACCOUNT.accountNo && BANK_ACCOUNT.accountName);
}

function payDeadline(createdAt: Date, BANK_ACCOUNT: SiteInfo["bank"]) {
  return formatDate(new Date(createdAt.getTime() + BANK_ACCOUNT.payWithinDays * 24 * 60 * 60 * 1000));
}

function orderEmail(o: OrderEmailData, info: SiteInfo) {
  const BANK_ACCOUNT = info.bank;
  const PICKUP_STORE = info.pickup;
  const ordersUrl = `${SITE_URL}/account/orders`;
  const d = o.delivery;
  const isTransfer = o.paymentMethod === "transfer";
  // 綠界線上付款：信用卡要在綠界付款頁完成；ATM／超商代碼取號後另外寄繳費資訊
  const onlineNote = !isEcpayPayment(o.paymentMethod)
    ? ""
    : o.paymentMethod === "credit"
      ? "如果還沒完成刷卡，可以到官網「我的訂單」按「繼續付款」。付款完成後會再寄一封付款成功通知。"
      : "轉帳帳號／繳費代碼會在您於綠界付款頁取號後另外寄給您，也可以在官網「我的訂單」查看。逾期未付款，訂單會自動取消。";
  const deadline = payDeadline(o.createdAt, BANK_ACCOUNT);

  // ---- 純文字版（收信軟體不顯示 HTML 時用）
  const text = [
    `親愛的 ${d.recipientName}，您好：`,
    "感謝您在 CH LIFE TECH 承禾生活科技訂購商品，我們已經收到您的訂單。",
    `訂單編號：${o.orderNo}\n下單日期：${formatDate(o.createdAt)}`,
    o.items
      .map(
        (i) =>
          `・${i.name}${optionText(i) ? `（${optionText(i)}）` : ""} × ${i.quantity}　${money(i.price * i.quantity)}${
            i.note ? `\n　客製化：${i.note}` : ""
          }`,
      )
      .join("\n"),
    `商品小計：${money(o.subtotal)}\n運費：${o.shippingFee === 0 ? "免運" : money(o.shippingFee)}\n總計：${money(o.total)}`,
    `配送方式：${deliveryText(d, PICKUP_STORE)}\n${d.method === "pickup" ? "取貨人" : "收件人"}：${d.recipientName}・${d.phone}${
      preferredText(d) ? `\n希望到貨：${preferredText(d)}（${PREFERRED_DATE_NOTICE}）` : ""
    }`,
    `付款方式：${paymentMethodLabel(o.paymentMethod)}`,
    ...(isTransfer
      ? [
          bankReady(BANK_ACCOUNT)
            ? `請於 ${deadline} 前轉帳 ${money(o.total)} 到以下帳戶：\n銀行：${BANK_ACCOUNT.bankName}（${BANK_ACCOUNT.bankCode}）\n帳號：${BANK_ACCOUNT.accountNo}\n戶名：${BANK_ACCOUNT.accountName}`
            : `請於 ${deadline} 前轉帳 ${money(o.total)}，匯款帳號請到官網「我的訂單」查看。`,
          `轉帳後請到「我的訂單」回報帳號末五碼：${ordersUrl}`,
        ]
      : o.paymentMethod === "store"
        ? ["請於門市取貨時現場付款。"]
        : onlineNote
          ? [onlineNote]
          : []),
    ...(d.method === "pickup" && PICKUP_STORE.hours ? [`取貨時間：${PICKUP_STORE.hours}`] : []),
    ...(o.note ? [`訂單備註：${o.note}`] : []),
    `查看訂單：${ordersUrl}`,
    "—",
    ...SIGNATURE_TEXT,
  ].join("\n\n");

  // ---- HTML 版
  const itemRows = o.items
    .map((i) => {
      const img = absoluteUrl(i.imageUrl);
      const option = optionText(i);
      return `<tr>
        <td width="52" style="padding:8px 0;vertical-align:top">${
          img
            ? `<img src="${escapeHtml(img)}" width="44" height="55" alt="" style="display:block;width:44px;height:55px;object-fit:cover;border-radius:6px;background:#eef0f4;border:0">`
            : ""
        }</td>
        <td style="padding:8px 8px;vertical-align:top;font-size:14px;line-height:1.6">
          ${escapeHtml(i.name)}
          <div style="font-size:12px;color:${MUTED}">${option ? `${escapeHtml(option)}・` : ""}${money(i.price)} × ${i.quantity}</div>${
            i.note
              ? `<div style="margin-top:6px;padding:6px 10px;background:#faf8f4;border-radius:6px;font-size:12px;line-height:1.6;color:#374151"><strong style="color:${NAVY}">客製化</strong>　${escapeHtml(i.note).replace(/\n/g, "<br>")}</div>`
              : ""
          }
        </td>
        <td align="right" style="padding:8px 0;vertical-align:top;font-size:14px;white-space:nowrap">${money(i.price * i.quantity)}</td>
      </tr>`;
    })
    .join("");

  const infoRow = (label: string, value: string) =>
    `<tr><td width="84" style="padding:4px 0;font-size:13px;color:${MUTED};vertical-align:top">${label}</td><td style="padding:4px 0;font-size:14px;line-height:1.6">${value}</td></tr>`;

  const bankRows = bankReady(BANK_ACCOUNT)
    ? [
        infoRow("銀行", `${escapeHtml(BANK_ACCOUNT.bankName)}（${escapeHtml(BANK_ACCOUNT.bankCode)}）`),
        infoRow("帳號", `<strong style="letter-spacing:1px">${escapeHtml(BANK_ACCOUNT.accountNo)}</strong>`),
        infoRow("戶名", escapeHtml(BANK_ACCOUNT.accountName)),
      ].join("")
    : infoRow("匯款帳號", `請到官網「我的訂單」查看`);

  const paymentBox = isTransfer
    ? `<tr><td style="padding:16px 32px 0">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND_SOFT};border-radius:10px;border-left:4px solid ${BRAND}">
        <tr><td style="padding:16px 18px">
          <p style="margin:0 0 8px;font-size:15px;font-weight:700;color:${NAVY}">請於 ${deadline} 前轉帳 ${money(o.total)}</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${bankRows}</table>
          <p style="margin:10px 0 0;font-size:13px;line-height:1.7;color:${INK_SOFT}">轉帳後請到官網「我的訂單」回報帳號末五碼，我們確認收款後就會為您出貨。</p>
        </td></tr>
      </table>
    </td></tr>`
    : o.paymentMethod === "store"
      ? `<tr><td style="padding:16px 32px 0"><p style="margin:0;padding:12px 16px;background:${BRAND_SOFT};border-radius:10px;font-size:14px;color:${NAVY}">付款方式：到店付款，請於門市取貨時現場付款。</p></td></tr>`
      : onlineNote
        ? `<tr><td style="padding:16px 32px 0"><p style="margin:0;padding:12px 16px;background:${BRAND_SOFT};border-radius:10px;font-size:14px;line-height:1.7;color:${NAVY}">付款方式：${escapeHtml(paymentMethodLabel(o.paymentMethod))}（綠界科技）<br>${escapeHtml(onlineNote)}</p></td></tr>`
        : "";

  const rows = `
    <tr><td style="padding:16px 32px 0">
      <h1 style="margin:0 0 20px;font-size:20px;font-weight:700;color:${NAVY};text-align:center;letter-spacing:2px">訂單成立通知</h1>
      <p style="margin:0 0 14px;font-size:15px;line-height:1.8">親愛的 ${escapeHtml(d.recipientName)}，您好：</p>
      <p style="margin:0 0 14px;font-size:15px;line-height:1.8">感謝您在 CH LIFE TECH 承禾生活科技訂購商品，我們已經收到您的訂單，以下是訂單明細。</p>
      <p style="margin:0;font-size:13px;color:${MUTED}">訂單編號 <strong style="color:${NAVY};font-size:15px;letter-spacing:1px">${escapeHtml(o.orderNo)}</strong>　｜　下單日期 ${formatDate(o.createdAt)}</p>
    </td></tr>
    ${paymentBox}
    <tr><td style="padding:20px 32px 0">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e4e1da;border-bottom:1px solid #e4e1da">${itemRows}</table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px">
        <tr><td style="padding:3px 0;font-size:13px;color:${MUTED}">商品小計</td><td align="right" style="padding:3px 0;font-size:14px">${money(o.subtotal)}</td></tr>
        <tr><td style="padding:3px 0;font-size:13px;color:${MUTED}">運費</td><td align="right" style="padding:3px 0;font-size:14px">${o.shippingFee === 0 ? "免運" : money(o.shippingFee)}</td></tr>
        <tr><td style="padding:8px 0 0;font-size:15px;font-weight:700">總計</td><td align="right" style="padding:8px 0 0;font-size:20px;font-weight:700;color:${NAVY}">${money(o.total)}</td></tr>
      </table>
    </td></tr>
    <tr><td style="padding:20px 32px 0">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#faf8f4;border-radius:10px">
        <tr><td style="padding:14px 18px">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            ${infoRow("配送方式", escapeHtml(deliveryText(d, PICKUP_STORE)))}
            ${
              preferredText(d)
                ? infoRow(
                    "希望到貨",
                    `${escapeHtml(preferredText(d))}<div style="font-size:12px;color:${MUTED}">${PREFERRED_DATE_NOTICE}</div>`,
                  )
                : ""
            }
            ${d.method === "pickup" && PICKUP_STORE.hours ? infoRow("取貨時間", escapeHtml(PICKUP_STORE.hours)) : ""}
            ${infoRow(d.method === "pickup" ? "取貨人" : "收件人", `${escapeHtml(d.recipientName)}・${escapeHtml(d.phone)}`)}
            ${infoRow("付款方式", escapeHtml(paymentMethodLabel(o.paymentMethod)))}
            ${o.note ? infoRow("訂單備註", escapeHtml(o.note)) : ""}
          </table>
        </td></tr>
      </table>
    </td></tr>
    <tr><td align="center" style="padding:22px 32px 0">
      <a href="${ordersUrl}" style="display:inline-block;padding:11px 30px;border:1px solid ${NAVY};color:${NAVY};text-decoration:none;border-radius:999px;font-size:14px;letter-spacing:1px">查看我的訂單</a>
      <p style="margin:14px 0 0;font-size:13px;line-height:1.7;color:${MUTED}">如果對訂單有任何問題，歡迎到官網會員中心「與我們聯絡」留言。</p>
    </td></tr>`;

  const { html, attachments } = emailLayout(rows);
  return {
    subject: `【CH LIFE TECH 承禾生活科技】訂單成立通知（訂單編號 ${o.orderNo}）`,
    text,
    html,
    attachments,
  };
}

export async function sendOrderConfirmationEmail(order: OrderEmailData) {
  await sendMail({ to: order.email, ...orderEmail(order, await getSiteInfo()) });
}

// 資料庫的訂單 → 信件資料（下單時和後台「重寄通知信」共用）
export function orderEmailDataOf(o: {
  orderNo: string;
  email: string;
  createdAt: Date;
  items: {
    name: string;
    variantName?: string | null;
    colorName?: string | null;
    customColor?: string | null;
    imageUrl?: string | null;
    price: number;
    quantity: number;
    note?: string | null;
    options?: string | null;
  }[];
  subtotal: number;
  shippingFee: number;
  total: number;
  paymentMethod?: string | null;
  delivery?: {
    method: string;
    recipientName: string;
    phone: string;
    address?: string | null;
    cvsBrand?: string | null;
    cvsStore?: string | null;
    preferredDate?: string | null;
    preferredTime?: string | null;
  } | null;
  note?: string | null;
}): OrderEmailData {
  const d = o.delivery;
  return {
    orderNo: o.orderNo,
    email: o.email,
    createdAt: o.createdAt,
    items: o.items.map((i) => ({
      name: i.name,
      variantName: specLabel(i.variantName, i.colorName),
      customColor: i.customColor ?? "",
      imageUrl: i.imageUrl ?? "",
      price: i.price,
      quantity: i.quantity,
      note: i.note ?? "",
      options: i.options ?? "",
    })),
    subtotal: o.subtotal,
    shippingFee: o.shippingFee,
    total: o.total,
    paymentMethod: o.paymentMethod ?? "transfer",
    delivery: {
      method: d?.method ?? "home",
      recipientName: d?.recipientName ?? "",
      phone: d?.phone ?? "",
      address: d?.address ?? "",
      cvsBrand: d?.cvsBrand ?? "",
      cvsStore: d?.cvsStore ?? "",
      preferredDate: d?.preferredDate ?? "",
      preferredTime: d?.preferredTime ?? "",
    },
    note: o.note ?? "",
  };
}
