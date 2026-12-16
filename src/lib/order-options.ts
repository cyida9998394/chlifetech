// 訂單相關的選項和限制，前端和後端共用
export const ORDER_STATUSES = [
  { value: "pending", label: "待出貨" },
  { value: "shipped", label: "已出貨" },
  { value: "completed", label: "已完成" },
  { value: "cancelled", label: "已取消" },
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number]["value"];

export function orderStatusLabel(value?: string | null) {
  return ORDER_STATUSES.find((s) => s.value === value)?.label ?? "待出貨";
}

// 超商取貨可以選的超商
export const CVS_BRANDS = [
  { value: "711", label: "7-ELEVEN" },
  { value: "family", label: "全家" },
  { value: "hilife", label: "萊爾富" },
  { value: "ok", label: "OK 超商" },
] as const;

export function cvsBrandLabel(value?: string | null) {
  return CVS_BRANDS.find((b) => b.value === value)?.label ?? "";
}

// 官網的付款方式：全部透過綠界（ecpay = 綠界的 ChoosePayment 值）
export const PAYMENT_METHODS = [
  { value: "credit", label: "信用卡", hint: "線上刷卡，付款完成馬上確認", ecpay: "Credit" },
  { value: "atm", label: "ATM 轉帳", hint: "取得您專屬的轉帳帳號，3 天內完成轉帳", ecpay: "ATM" },
  { value: "cvs_code", label: "超商代碼", hint: "到超商機台輸入繳費代碼，7 天內付款", ecpay: "CVS" },
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number]["value"];

// ATM／超商代碼的繳費期限（綠界參數：ATM 用天、超商代碼用分鐘）
export const ATM_EXPIRE_DAYS = 3;
export const CVS_CODE_EXPIRE_MINUTES = 7 * 24 * 60;
// 信用卡沒付款（例如關掉付款頁）的訂單，保留多久可以繼續付款
export const CREDIT_PAY_HOURS = 24;

export function findPaymentMethod(value: unknown) {
  return PAYMENT_METHODS.find((p) => p.value === value);
}

export function isEcpayPayment(value?: string | null) {
  return PAYMENT_METHODS.some((p) => p.value === value);
}

// 舊訂單的付款方式：銀行轉帳（transfer）、貨到付款（cod）；人工訂單：到店付款（store）、銀行轉帳
const OTHER_PAYMENT_LABELS: Record<string, string> = { transfer: "銀行轉帳", store: "到店付款", cod: "貨到付款" };

export function paymentMethodLabel(value?: string | null) {
  return findPaymentMethod(value)?.label ?? OTHER_PAYMENT_LABELS[value ?? ""] ?? "銀行轉帳";
}

// 付款狀態：綠界付款由綠界通知自動改；人工訂單由管理者確認收款後改
export function paymentStatusLabel(status?: string | null) {
  return status === "paid" ? "已付款" : "待付款";
}

// 7-11 取貨的收件人姓名：綠界規定中文 2～5 字或英文 4～10 字，不能有數字和符號
export function isValidCvsReceiverName(name: string) {
  return /^[\u4e00-\u9fff]{2,5}$/.test(name) || /^[A-Za-z][A-Za-z ]{2,8}[A-Za-z]$/.test(name);
}

// 7-11 取貨要手機號碼（09 開頭 10 碼），會傳簡訊通知到貨
export function normalizeMobile(phone: string) {
  const digits = phone.replace(/[\s-]/g, "");
  return /^09\d{8}$/.test(digits) ? digits : "";
}

// 轉帳帳號末五碼
export function isValidLast5(value: string) {
  return /^\d{5}$/.test(value);
}

export const MAX_RECIPIENT_NAME = 30;
export const MAX_ADDRESS = 120;
export const MAX_STORE = 40;
export const MAX_ORDER_NOTE = 300;
export const MAX_ITEM_NOTE = 300;
export const MAX_TRACKING = 40;

// 台灣手機（09 開頭 10 碼）或市話（含區碼 9–10 碼），可以有 - 或空白
export function isValidPhone(value: string) {
  const digits = value.replace(/[\s-]/g, "");
  return /^09\d{8}$/.test(digits) || /^0[2-8]\d{7,8}$/.test(digits);
}

// 運費設定：宅配、超商各一個金額，加上滿額免運門檻（0 = 沒有免運）
export type ShippingSettings = { home: number; cvs: number; freeOver: number };

export function shippingFee(settings: ShippingSettings, method: string, subtotal: number) {
  // 門市自取不收運費
  if (method === "pickup") return 0;
  if (settings.freeOver > 0 && subtotal >= settings.freeOver) return 0;
  return method === "cvs" ? settings.cvs : settings.home;
}

// 會員的預設收件資料
export type ShippingInfo = { recipientName: string; phone: string; address: string; cvsBrand: string; cvsStore: string };

export const EMPTY_SHIPPING_INFO: ShippingInfo = { recipientName: "", phone: "", address: "", cvsBrand: "", cvsStore: "" };

// 檢查並整理收件資料（每一欄都可以空白，有填才檢查格式）；回傳錯誤訊息或整理好的資料
export function cleanShippingInfo(input: Partial<Record<keyof ShippingInfo, unknown>>): { info: ShippingInfo; error: string | null } {
  const text = (v: unknown) => String(v ?? "").trim();
  const info: ShippingInfo = {
    recipientName: text(input.recipientName),
    phone: text(input.phone),
    address: text(input.address),
    cvsBrand: CVS_BRANDS.find((b) => b.value === input.cvsBrand)?.value ?? "",
    cvsStore: text(input.cvsStore),
  };
  if (info.recipientName.length > MAX_RECIPIENT_NAME) return { info, error: `收件人姓名最多 ${MAX_RECIPIENT_NAME} 個字。` };
  if (info.phone && !isValidPhone(info.phone)) return { info, error: "請輸入正確的聯絡電話，例如 0912-345-678。" };
  if (info.address.length > MAX_ADDRESS) return { info, error: `地址最多 ${MAX_ADDRESS} 個字。` };
  if (info.cvsStore.length > MAX_STORE) return { info, error: `門市名稱最多 ${MAX_STORE} 個字。` };
  if (info.cvsStore && !info.cvsBrand) return { info, error: "請選擇超商。" };
  return { info, error: null };
}

// 希望到貨日期（選填）：最早下單後第 3 天、最晚第 30 天（台灣時間）；實際到貨依物流狀況
export const PREFERRED_DATE_MIN_DAYS = 3;
export const PREFERRED_DATE_MAX_DAYS = 30;
export const PREFERRED_DATE_NOTICE = "實際到貨日期會依物流狀況而定，我們會盡量配合，但無法保證準時送達。";

function taipeiDayString(base: Date, plusDays: number) {
  return new Date(base.getTime() + 8 * 60 * 60 * 1000 + plusDays * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function preferredDateRange(now = new Date()) {
  return { min: taipeiDayString(now, PREFERRED_DATE_MIN_DAYS), max: taipeiDayString(now, PREFERRED_DATE_MAX_DAYS) };
}

// 空字串 = 沒有指定；有填就要是範圍內的 YYYY-MM-DD
export function isValidPreferredDate(value: string, now = new Date()) {
  if (value === "") return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const { min, max } = preferredDateRange(now);
  return value >= min && value <= max;
}

// 希望到貨時段（只有宅配可以選）：照宅配業者常見的時段，空字串 = 不指定
export const PREFERRED_TIMES = [
  { value: "", label: "不指定" },
  { value: "morning", label: "13 點前" },
  { value: "afternoon", label: "14～18 點" },
] as const;

export function preferredTimeOf(value: unknown) {
  return PREFERRED_TIMES.find((t) => t.value === value && t.value !== "")?.value ?? "";
}

export function preferredTimeLabel(value?: string | null) {
  return PREFERRED_TIMES.find((t) => t.value === value && t.value !== "")?.label ?? "";
}
