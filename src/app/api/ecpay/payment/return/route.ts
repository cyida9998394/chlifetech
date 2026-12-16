import { readEcpayForm } from "@/lib/ecpay/form";
import { handlePaymentInfo, handlePaymentResult } from "@/lib/ecpay/payment";
import { seeOther } from "@/lib/ecpay/origin";

// 使用者從綠界回到我們網站（信用卡付款結果，或 ATM／超商代碼取號結果）
// 資料有檢查碼才採用；最後一律帶使用者回「我的訂單」
export async function POST(request: Request) {
  const data = await readEcpayForm(request);
  let path = "/account/orders";
  if (data.vAccount || data.PaymentNo) {
    const r = await handlePaymentInfo(data);
    if (r) path = `/account/orders?order=${r.orderNo}&result=${r.issued ? "info" : "failed"}`;
  } else if (data.RtnCode) {
    const r = await handlePaymentResult(data);
    if (r) path = `/account/orders?order=${r.orderNo}&result=${r.paid ? "paid" : "failed"}`;
  }
  return seeOther(request, path);
}

// 綠界的「返回商店」按鈕用 GET
export async function GET(request: Request) {
  return seeOther(request, "/account/orders");
}
