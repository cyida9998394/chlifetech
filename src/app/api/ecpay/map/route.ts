import { getCurrentUser } from "@/lib/auth";
import { autoPostPage } from "@/lib/ecpay/form";
import { mapParams } from "@/lib/ecpay/logistics";
import { requestOrigin, seeOther } from "@/lib/ecpay/origin";

// 打開綠界 7-11 電子地圖選門市：/api/ecpay/map?mobile=1
export async function GET(request: Request) {
  const me = await getCurrentUser();
  if (!me) return seeOther(request, "/login");
  const mobile = new URL(request.url).searchParams.get("mobile") === "1";
  const { action, params } = mapParams(requestOrigin(request), mobile);
  return autoPostPage(action, params, "正在打開 7-11 門市地圖⋯");
}
