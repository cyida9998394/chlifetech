import { ecpayError, ecpayOk, readEcpayForm } from "@/lib/ecpay/form";
import { handlePaymentResult } from "@/lib/ecpay/payment";

// 綠界付款結果通知（ReturnURL，伺服器對伺服器）：驗證檢查碼後更新訂單，回「1|OK」
export async function POST(request: Request) {
  const data = await readEcpayForm(request);
  const result = await handlePaymentResult(data);
  if (!result) return ecpayError("0|CheckMacValue Error");
  return ecpayOk();
}
