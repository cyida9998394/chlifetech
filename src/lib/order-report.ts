import "server-only";
import { deliveryLabel } from "@/lib/delivery";
import { orderStatusLabel, paymentMethodLabel, paymentStatusLabel } from "@/lib/order-options";

// 給會計師對帳的訂單報表（CSV）：Excel 直接開啟、中文不亂碼
// 只放對帳需要的欄位，不放電話、Email、地址等個資

export type ReportOrder = {
  orderNo: string;
  createdAt: Date;
  source?: string | null;
  status?: string | null;
  paymentMethod?: string | null;
  paymentStatus?: string | null;
  paidAt?: Date | null;
  subtotal: number;
  shippingFee: number;
  total: number;
  note?: string | null;
  delivery?: { method?: string | null; recipientName?: string | null } | null;
  items: {
    productNo?: string | null;
    name: string;
    variantName?: string | null;
    customColor?: string | null;
    options?: string | null;
    price: number;
    quantity: number;
  }[];
};

// 台灣時間的日期字串 YYYY-MM-DD
export function taipeiDate(d?: Date | null) {
  if (!d) return "";
  return new Date(d.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function taipeiTime(d: Date) {
  return new Date(d.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(11, 16);
}

// 「YYYY-MM-DD」（台灣時間）→ 那天 00:00 的 UTC 時間；格式不對回傳 null
export function taipeiDayStart(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00+08:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

// CSV 欄位：有逗號、引號、換行就加引號；開頭是 = + - @ 的文字前面加 '，避免在 Excel 被當成公式執行
function cell(value: string | number) {
  if (typeof value === "number") return String(value);
  let text = value;
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function toCsv(rows: (string | number)[][]) {
  // 開頭加 BOM，Excel 才會用 UTF-8 讀，中文不會變亂碼
  return "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

const sourceLabel = (s?: string | null) => (s === "manual" ? "人工訂單" : "官網");
const isCancelled = (o: ReportOrder) => o.status === "cancelled";

function paymentStatusText(o: ReportOrder) {
  if (o.paymentMethod === "cod") return "貨到付款";
  return paymentStatusLabel(o.paymentStatus);
}

// 訂單總表：一張訂單一列，最後一列是合計（不含已取消）
export function ordersCsv(orders: ReportOrder[]) {
  const head = [
    "訂單編號",
    "下單日期",
    "下單時間",
    "來源",
    "訂購人",
    "配送方式",
    "付款方式",
    "付款狀態",
    "付款日期",
    "商品小計",
    "運費",
    "總計",
    "訂單狀態",
    "發票號碼",
    "備註",
  ];
  const rows = orders.map((o) => [
    o.orderNo,
    taipeiDate(o.createdAt),
    taipeiTime(o.createdAt),
    sourceLabel(o.source),
    o.delivery?.recipientName ?? "",
    deliveryLabel(o.delivery?.method),
    paymentMethodLabel(o.paymentMethod),
    paymentStatusText(o),
    taipeiDate(o.paidAt),
    o.subtotal,
    o.shippingFee,
    o.total,
    orderStatusLabel(o.status),
    "",
    o.note ?? "",
  ]);
  const valid = orders.filter((o) => !isCancelled(o));
  const sum = (pick: (o: ReportOrder) => number) => valid.reduce((s, o) => s + pick(o), 0);
  const footer = [
    `合計（${valid.length} 筆，不含已取消）`,
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    sum((o) => o.subtotal),
    sum((o) => o.shippingFee),
    sum((o) => o.total),
    "",
    "",
    "",
  ];
  return toCsv([head, ...rows, footer]);
}

// 商品明細：一項商品一列，方便算各商品的營收；最後一列是合計（不含已取消）
export function itemsCsv(orders: ReportOrder[]) {
  const head = ["訂單編號", "下單日期", "來源", "訂單狀態", "商品編號", "品名", "款式／配色", "單價", "數量", "小計"];
  const rows: (string | number)[][] = [];
  let qty = 0;
  let amount = 0;
  for (const o of orders) {
    for (const i of o.items) {
      const option = i.customColor
        ? `自訂 ${i.customColor.toUpperCase()}`
        : [i.variantName, i.options].filter(Boolean).join("・");
      rows.push([
        o.orderNo,
        taipeiDate(o.createdAt),
        sourceLabel(o.source),
        orderStatusLabel(o.status),
        i.productNo ?? "",
        i.name,
        option,
        i.price,
        i.quantity,
        i.price * i.quantity,
      ]);
      if (!isCancelled(o)) {
        qty += i.quantity;
        amount += i.price * i.quantity;
      }
    }
  }
  const footer = ["合計（不含已取消）", "", "", "", "", "", "", "", qty, amount];
  return toCsv([head, ...rows, footer]);
}
