import { getCurrentUser } from "@/lib/auth";
import { autoPostPage } from "@/lib/ecpay/form";
import { mapParams } from "@/lib/ecpay/logistics";
import { ecpayDisabledReason } from "@/lib/ecpay/config";
import { requestOrigin, seeOther } from "@/lib/ecpay/origin";

// 打開綠界 7-11 電子地圖選門市：/api/ecpay/map?mobile=1
export async function GET(request: Request) {
  const me = await getCurrentUser();
  if (!me) return seeOther(request, "/login");
  // 正式網站還沒設定好正式模式和金鑰時，不打開地圖（避免連到測試環境）
  const disabled = ecpayDisabledReason();
  if (disabled) return new Response(disabled, { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const mobile = new URL(request.url).searchParams.get("mobile") === "1";
  const { action, params } = mapParams(requestOrigin(request), mobile);
  return autoPostPage(action, params, "正在打開 7-11 門市地圖⋯");
}
