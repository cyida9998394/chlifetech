import { ecpayError, ecpayOk, readEcpayForm } from "@/lib/ecpay/form";
import { handleLogisticsNotify } from "@/lib/ecpay/logistics";

// 綠界物流狀態通知（7-11 交貨便）
export async function POST(request: Request) {
  const data = await readEcpayForm(request);
  if (!(await handleLogisticsNotify(data))) return ecpayError("0|Error");
  return ecpayOk();
}
