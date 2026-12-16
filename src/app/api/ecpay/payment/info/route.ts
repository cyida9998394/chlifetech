import { ecpayError, ecpayOk, readEcpayForm } from "@/lib/ecpay/form";
import { handlePaymentInfo } from "@/lib/ecpay/payment";

// 綠界取號結果通知（PaymentInfoURL）：ATM 虛擬帳號／超商代碼
export async function POST(request: Request) {
  const data = await readEcpayForm(request);
  const result = await handlePaymentInfo(data);
  if (!result) return ecpayError("0|CheckMacValue Error");
  return ecpayOk();
}
