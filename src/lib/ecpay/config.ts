import "server-only";

// 綠界設定（全部從環境變數讀，金鑰不會出現在前台）
// ECPAY_MODE = "stage"（測試，預設）或 "production"（正式）
// 測試模式沒有設定金鑰時，使用綠界官方公開的測試帳號（developers.ecpay.com.tw 測試介接資訊）
//
// 金流：ECPAY_MERCHANT_ID / ECPAY_HASH_KEY / ECPAY_HASH_IV
// 物流：ECPAY_LOGISTICS_MERCHANT_ID / ECPAY_LOGISTICS_HASH_KEY / ECPAY_LOGISTICS_HASH_IV
// 寄件人（7-11 交貨便）：ECPAY_SENDER_NAME（中文 2～5 字）/ ECPAY_SENDER_PHONE（09 開頭 10 碼）

const STAGE_PAYMENT = { merchantId: "3002607", hashKey: "pwFHCqoQZGmho4w6", hashIV: "EkRm7iFT261dpevs" };
const STAGE_LOGISTICS = { merchantId: "2000933", hashKey: "XBERn1YOvpM9nfZc", hashIV: "h1ONHk4P4yqbl5LK" };

export type EcpayKeys = { merchantId: string; hashKey: string; hashIV: string };

export function ecpayMode(): "stage" | "production" {
  // 容許前後空白、大小寫不同（例如 "Production "）
  return process.env.ECPAY_MODE?.replace(/["'\s]/g, "").toLowerCase() === "production" ? "production" : "stage";
}

export function isStage() {
  return ecpayMode() === "stage";
}

// 正式網站（Vercel production）一定要是正式模式而且金鑰齊全，否則不開放付款，避免用測試帳號收款
export function ecpayDisabledReason(): string | null {
  const onProductionSite = process.env.VERCEL_ENV === "production";
  if (onProductionSite && isStage()) return "線上付款功能尚未開放，請稍後再試。";
  if (!isStage()) {
    const p = paymentKeys();
    const l = logisticsKeys();
    if (!p.merchantId || !p.hashKey || !p.hashIV || !l.merchantId || !l.hashKey || !l.hashIV) {
      return "線上付款設定不完整，請聯絡我們。";
    }
  }
  return null;
}

function keysFrom(prefix: string, stage: EcpayKeys): EcpayKeys {
  const merchantId = process.env[`${prefix}MERCHANT_ID`]?.trim() ?? "";
  const hashKey = process.env[`${prefix}HASH_KEY`]?.trim() ?? "";
  const hashIV = process.env[`${prefix}HASH_IV`]?.trim() ?? "";
  if (merchantId && hashKey && hashIV) return { merchantId, hashKey, hashIV };
  return isStage() ? stage : { merchantId, hashKey, hashIV };
}

export function paymentKeys(): EcpayKeys {
  return keysFrom("ECPAY_", STAGE_PAYMENT);
}

export function logisticsKeys(): EcpayKeys {
  return keysFrom("ECPAY_LOGISTICS_", STAGE_LOGISTICS);
}

export function sender() {
  return {
    name: process.env.ECPAY_SENDER_NAME?.trim() || (isStage() ? "承禾測試" : ""),
    phone: process.env.ECPAY_SENDER_PHONE?.trim() || (isStage() ? "0912345678" : ""),
  };
}

const HOSTS = {
  stage: { payment: "https://payment-stage.ecpay.com.tw", logistics: "https://logistics-stage.ecpay.com.tw" },
  production: { payment: "https://payment.ecpay.com.tw", logistics: "https://logistics.ecpay.com.tw" },
};

export const ecpayUrls = () => {
  const h = HOSTS[ecpayMode()];
  return {
    aioCheckout: `${h.payment}/Cashier/AioCheckOut/V5`,
    map: `${h.logistics}/Express/map`,
    createShipment: `${h.logistics}/Express/Create`,
    printC2C: `${h.logistics}/Express/PrintUniMartC2COrderInfo`,
  };
};

// 綠界從伺服器端通知我們（付款結果、取號結果、物流狀態）用的網址
// 正式網站用官網網址；Vercel 預覽版用這次部署的網址；可以用 ECPAY_CALLBACK_BASE_URL 指定
// 預覽版有「部署保護」時，加上 Vercel 的保護略過參數，綠界才進得來
export function callbackUrl(path: string) {
  const base =
    process.env.ECPAY_CALLBACK_BASE_URL?.replace(/\/$/, "") ||
    (process.env.VERCEL_ENV === "production"
      ? "https://www.chlifetech.com.tw"
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "http://localhost:3001");
  return withBypass(`${base}${path}`);
}

// 瀏覽器從綠界回到我們網站的網址（用使用者目前所在的網域）
export function browserReturnUrl(origin: string, path: string) {
  return withBypass(`${origin.replace(/\/$/, "")}${path}`);
}

function withBypass(url: string) {
  const secret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  if (!secret || process.env.VERCEL_ENV === "production") return url;
  return `${url}${url.includes("?") ? "&" : "?"}x-vercel-protection-bypass=${encodeURIComponent(secret)}`;
}

// 綠界要的時間格式：yyyy/MM/dd HH:mm:ss（台灣時間）
export function ecpayDate(d = new Date()) {
  const t = new Date(d.getTime() + 8 * 60 * 60 * 1000).toISOString();
  return `${t.slice(0, 4)}/${t.slice(5, 7)}/${t.slice(8, 10)} ${t.slice(11, 19)}`;
}

// 綠界回傳的台灣時間字串（yyyy/MM/dd 或 yyyy/MM/dd HH:mm:ss）→ Date；只有日期時當作那天 23:59:59
export function parseEcpayDate(text: string | undefined | null) {
  const m = String(text ?? "").match(/^(\d{4})\/(\d{2})\/(\d{2})(?: (\d{2}):(\d{2}):(\d{2}))?$/);
  if (!m) return null;
  const [, y, mo, da, h = "23", mi = "59", s = "59"] = m;
  const d = new Date(`${y}-${mo}-${da}T${h}:${mi}:${s}+08:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

// 每次送綠界都要用新的編號（同一筆訂單重新付款也要換號）：前綴 + 訂單編號 + 時間碼，最多 20 碼英數字
export function newTradeNo(prefix: "P" | "L", orderNo: string) {
  return `${prefix}${orderNo}${Date.now().toString(36).toUpperCase().slice(-6)}`.slice(0, 20);
}
