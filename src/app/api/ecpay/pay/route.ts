import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { OrderModel } from "@/models/order";
import { ecpayDisabledReason } from "@/lib/ecpay/config";
import { autoPostPage } from "@/lib/ecpay/form";
import { buildCheckoutParams } from "@/lib/ecpay/payment";
import { requestOrigin, seeOther } from "@/lib/ecpay/origin";
import { expireUnpaidOrders } from "@/lib/order-expiry";
import { isEcpayPayment } from "@/lib/order-options";

// 前往綠界付款：/api/ecpay/pay?order=訂單編號（只能付自己的、還沒付款的訂單）
export async function GET(request: Request) {
  const me = await getCurrentUser();
  if (!me) return seeOther(request, "/login");
  const orderNo = new URL(request.url).searchParams.get("order") ?? "";
  if (!/^\d{10}$/.test(orderNo)) return seeOther(request, "/account/orders");

  await expireUnpaidOrders();
  await connectDB();
  const order = await OrderModel.findOne({ orderNo, userId: me.id }).lean();
  const back = `/account/orders?order=${orderNo}`;
  if (!order || !isEcpayPayment(order.paymentMethod)) return seeOther(request, "/account/orders");
  if (order.status !== "pending" || order.paymentStatus === "paid") return seeOther(request, back);
  // ATM／超商代碼已經取過號：直接看訂單上的帳號或代碼，不重複取號
  if (order.ecpay?.vAccount || order.ecpay?.paymentNo) return seeOther(request, back);
  if (ecpayDisabledReason()) return seeOther(request, `${back}&result=disabled`);

  const { action, params } = await buildCheckoutParams(order, requestOrigin(request));
  return autoPostPage(action, params, "正在前往綠界付款頁⋯");
}
