import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { requireUserPage } from "@/lib/auth";
import { OrderModel } from "@/models/order";
import OrderCard, { toOrderView } from "@/components/order-card";
import CancelOrderButton from "@/components/account/cancel-order-button";
import TransferPanel from "@/components/account/transfer-panel";
import EcpayPayPanel from "@/components/account/ecpay-pay-panel";
import { getSiteInfo } from "@/lib/site-info";
import { expireUnpaidOrders } from "@/lib/order-expiry";
import { isEcpayPayment } from "@/lib/order-options";
import { EmptyState } from "@/components/account/ui";
import { PageTitle } from "@/components/admin/ui";

// 從綠界回來時的提示
const RESULT_TEXT: Record<string, { tone: "ok" | "warn"; title: string; text: string }> = {
  paid: { tone: "ok", title: "付款成功，謝謝您的購買！", text: "我們會盡快為您出貨，出貨後可以在這裡查看物流狀態。" },
  info: { tone: "ok", title: "訂單已成立，請在期限內完成付款", text: "繳費資訊在下方訂單裡，也已經寄到您的信箱。付款後系統會自動確認。" },
  failed: { tone: "warn", title: "付款沒有完成", text: "您可以按下方訂單的「繼續付款」再試一次，或換一種付款方式重新下單。" },
  disabled: { tone: "warn", title: "線上付款暫時無法使用", text: "請稍後再試，或聯絡我們。" },
};

export default async function AccountOrdersPage({ searchParams }: PageProps<"/account/orders">) {
  const me = await requireUserPage();
  if (me.role === "admin") redirect("/account");
  const params = await searchParams;
  const orderNo = typeof params.order === "string" ? params.order : typeof params.placed === "string" ? params.placed : "";
  const resultKey = typeof params.result === "string" ? params.result : "";

  await expireUnpaidOrders();
  await connectDB();
  const [orders, info] = await Promise.all([
    OrderModel.find({ userId: me.id }).sort({ createdAt: -1 }).limit(100).lean(),
    getSiteInfo(),
  ]);

  // 提示依訂單「現在」的狀態顯示：已付款就只顯示付款成功，已取消就不顯示
  const target = orderNo ? orders.find((o) => o.orderNo === orderNo) : undefined;
  const result =
    !resultKey || target?.status === "cancelled"
      ? undefined
      : target?.paymentStatus === "paid" && resultKey !== "disabled"
        ? RESULT_TEXT.paid
        : RESULT_TEXT[resultKey];

  return (
    <>
      <PageTitle title="我的訂單" desc="您在承禾生活科技官網的訂單、付款和物流狀態。" />
      {result && (
        <div
          className={`mb-5 rounded-2xl border px-5 py-4 text-sm ${
            result.tone === "ok" ? "border-green-200 bg-green-50 text-green-800" : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
          role="status"
        >
          <p className="font-bold">
            {result.title}
            {orderNo && <span className="ml-2 font-normal tabular-nums">訂單編號 {orderNo}</span>}
          </p>
          <p className="mt-1">{result.text}</p>
        </div>
      )}
      {orders.length === 0 ? (
        <EmptyState title="目前還沒有訂單" desc="在產品頁加入購物車，到購物車按「前往結帳」就可以下單。" />
      ) : (
        <div className="m-stagger-children flex flex-col gap-4">
          {orders.map((o) => {
            const view = toOrderView(o);
            const unpaid = view.paymentStatus !== "paid" && view.status === "pending";
            return (
              <OrderCard
                key={view.id}
                order={view}
                extra={
                  unpaid && isEcpayPayment(view.paymentMethod) ? (
                    <EcpayPayPanel order={view} />
                  ) : unpaid && view.paymentMethod === "transfer" ? (
                    // 舊的銀行轉帳訂單
                    <TransferPanel orderId={view.id} total={view.total} reported={view.transferLast5} bank={info.bank} />
                  ) : undefined
                }
                actions={
                  // 已付款的線上訂單不能自己取消（要退款），請聯絡我們
                  view.status === "pending" && !(view.paymentStatus === "paid" && isEcpayPayment(view.paymentMethod)) ? (
                    <CancelOrderButton orderId={view.id} orderNo={view.orderNo} />
                  ) : undefined
                }
              />
            );
          })}
        </div>
      )}
    </>
  );
}
