import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { requireUserPage } from "@/lib/auth";
import { OrderModel } from "@/models/order";
import OrderCard, { toOrderView } from "@/components/order-card";
import CancelOrderButton from "@/components/account/cancel-order-button";
import TransferPanel from "@/components/account/transfer-panel";
import { getSiteInfo } from "@/lib/site-info";
import { EmptyState } from "@/components/account/ui";
import { PageTitle } from "@/components/admin/ui";

export default async function AccountOrdersPage({ searchParams }: PageProps<"/account/orders">) {
  const me = await requireUserPage();
  if (me.role === "admin") redirect("/account");
  const params = await searchParams;
  const placed = typeof params.placed === "string" ? params.placed : "";

  await connectDB();
  const [orders, info] = await Promise.all([
    OrderModel.find({ userId: me.id }).sort({ createdAt: -1 }).limit(100).lean(),
    getSiteInfo(),
  ]);

  return (
    <>
      <PageTitle title="我的訂單" desc="您在承禾生活科技官網的訂單。選擇銀行轉帳的訂單，轉帳後請回報帳號末五碼。" />
      {placed && (
        <div className="mb-5 rounded-2xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-800" role="status">
          <p className="font-bold">訂單已成立，謝謝您的購買！</p>
          <p className="mt-1">訂單編號 {placed}。選擇銀行轉帳的話，請依下方的匯款資訊完成轉帳並回報末五碼；我們出貨後會在這裡更新狀態和物流單號。</p>
        </div>
      )}
      {orders.length === 0 ? (
        <EmptyState title="目前還沒有訂單" desc="在產品頁加入購物車，到購物車按「前往結帳」就可以下單。" />
      ) : (
        <div className="m-stagger-children flex flex-col gap-4">
          {orders.map((o) => {
            const view = toOrderView(o);
            return (
              <OrderCard
                key={view.id}
                order={view}
                extra={
                  view.paymentMethod === "transfer" && view.paymentStatus !== "paid" && view.status !== "cancelled" ? (
                    <TransferPanel orderId={view.id} total={view.total} reported={view.transferLast5} bank={info.bank} />
                  ) : undefined
                }
                actions={view.status === "pending" ? <CancelOrderButton orderId={view.id} orderNo={view.orderNo} /> : undefined}
              />
            );
          })}
        </div>
      )}
    </>
  );
}
