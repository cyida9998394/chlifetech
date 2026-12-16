import { isValidObjectId } from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { autoPostPage } from "@/lib/ecpay/form";
import { printParams } from "@/lib/ecpay/logistics";

// 後台：列印 7-11 交貨便託運單 /api/ecpay/logistics/print?id=訂單ID（只有管理者）
export async function GET(request: Request) {
  const me = await getCurrentUser();
  if (me?.role !== "admin") return new Response("沒有權限。", { status: 403 });
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!isValidObjectId(id)) return new Response("找不到這筆訂單。", { status: 404 });
  const form = await printParams(id);
  if (!form) return new Response("這筆訂單還沒有建立寄件單。", { status: 404 });
  return autoPostPage(form.action, form.params, "正在打開託運單⋯");
}
