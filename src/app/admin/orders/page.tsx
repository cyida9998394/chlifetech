import Link from "next/link";
import { connectDB } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { OrderModel } from "@/models/order";
import { getShippingSettings } from "@/lib/shipping";
import { ORDER_STATUSES, isEcpayPayment } from "@/lib/order-options";
import { expireUnpaidOrders } from "@/lib/order-expiry";
import OrderCard, { toOrderView } from "@/components/order-card";
import OrderControls from "@/components/admin/order-controls";
import ShippingSettingsForm from "@/components/admin/shipping-settings-form";
import { taipeiDate } from "@/lib/order-report";
import { PageTitle } from "@/components/admin/ui";

function escapeRegex(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function filterHref(status: string, q: string) {
  const query = new URLSearchParams();
  if (status) query.set("status", status);
  if (q) query.set("q", q);
  const qs = query.toString();
  return qs ? `/admin/orders?${qs}` : "/admin/orders";
}

export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdminPage();
  // 順便取消逾期沒付款的綠界訂單（補回庫存）
  await expireUnpaidOrders();
  const params = await searchParams;
  const status = ORDER_STATUSES.find((s) => s.value === params.status)?.value ?? "";
  const q = typeof params.q === "string" ? params.q.trim() : "";

  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (q) {
    const re = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ orderNo: re }, { email: re }, { "delivery.recipientName": re }, { "delivery.phone": re }, { lineId: re }];
  }

  await connectDB();
  const [orders, counts, shipping] = await Promise.all([
    OrderModel.find(filter).sort({ createdAt: -1 }).limit(200).lean(),
    OrderModel.aggregate<{ _id: string; count: number }>([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    getShippingSettings(),
  ]);
  // 匯出報表預設：這個月 1 號到今天（台灣時間）
  const today = taipeiDate(new Date());
  const monthStart = `${today.slice(0, 8)}01`;
  const countOf = (s: string) => counts.find((c) => c._id === s)?.count ?? 0;
  const total = counts.reduce((sum, c) => sum + c.count, 0);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageTitle title="訂單管理" desc={`目前 ${countOf("pending")} 筆待出貨；銀行轉帳的訂單請確認收款後再出貨。`} />
        <Link
          href="/admin/orders/new"
          className="rounded-full bg-brand-navy px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-navy/85"
        >
          ＋ 新增人工訂單
        </Link>
      </div>

      <section className="mb-6 rounded-2xl border border-line bg-white p-6">
        <p className="mb-4 text-sm font-bold text-ink">運費設定</p>
        <ShippingSettingsForm initial={shipping} />
      </section>

      <section className="mb-6 rounded-2xl border border-line bg-white p-6">
        <p className="text-sm font-bold text-ink">匯出報表</p>
        <p className="mt-1 mb-4 text-xs text-ink/50">
          下載 CSV 檔給會計師對帳，Excel 可以直接開啟。只包含對帳需要的資料，不含電話、Email、地址；最後一列是合計（不含已取消）。
        </p>
        <form action="/admin/orders/export" method="get" className="flex flex-wrap items-end gap-4">
          <label className="flex flex-col gap-1 text-xs font-medium text-ink/70">
            開始日期
            <input type="date" name="from" required defaultValue={monthStart} className="rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand" />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-ink/70">
            結束日期
            <input type="date" name="to" required defaultValue={today} className="rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand" />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-ink/70">
            日期依據
            <select name="by" defaultValue="created" className="rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand">
              <option value="created">下單日期</option>
              <option value="paid">付款日期（只含已付款）</option>
            </select>
          </label>
          <label className="flex items-center gap-2 pb-2 text-sm text-ink/70">
            <input type="checkbox" name="cancelled" value="1" className="accent-brand-navy" />
            包含已取消的訂單
          </label>
          <div className="flex gap-2 pb-0.5">
            <button
              type="submit"
              name="type"
              value="orders"
              className="rounded-full bg-brand-navy px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-navy/85"
            >
              下載訂單總表
            </button>
            <button
              type="submit"
              name="type"
              value="items"
              className="rounded-full border border-brand-navy px-4 py-2 text-sm font-medium text-brand-navy transition-colors hover:bg-brand-navy hover:text-white"
            >
              下載商品明細
            </button>
          </div>
        </form>
      </section>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[{ value: "", label: "全部", count: total }, ...ORDER_STATUSES.map((s) => ({ ...s, count: countOf(s.value) }))].map((f) => (
            <Link
              key={f.value}
              href={filterHref(f.value, q)}
              className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                status === f.value ? "border-ink bg-ink text-white" : "border-line bg-white text-ink/60 hover:text-ink"
              }`}
            >
              {f.label} <span className="opacity-60">{f.count}</span>
            </Link>
          ))}
        </div>
        <form className="flex gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <input
            name="q"
            defaultValue={q}
            placeholder="搜尋訂單編號、姓名、電話、Email、LINE"
            className="w-64 rounded-full border border-line bg-white px-4 py-2 text-sm outline-none focus:border-ink"
          />
          <button className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/85">搜尋</button>
        </form>
      </div>

      {orders.length === 0 ? (
        <p className="rounded-2xl border border-line bg-white px-6 py-10 text-center text-sm text-ink/40">沒有符合的訂單</p>
      ) : (
        <div className="flex flex-col gap-4">
          {orders.map((o) => {
            const view = toOrderView(o);
            return (
              <div key={view.id}>
                <p className="mb-1.5 text-xs text-ink/50">
                  {o.source === "manual" ? (
                    <>
                      <span className="mr-2 rounded-full bg-brand-soft px-2 py-0.5 font-medium text-brand-navy">人工訂單</span>
                      {o.createdBy ? `由 ${o.createdBy} 建立` : ""}
                      {o.email ? `・${o.email}` : ""}
                      {o.stockDeducted === false ? "・未扣庫存" : ""}
                    </>
                  ) : (
                    <>
                      會員：
                      <Link href={`/admin/users/${o.userId}`} className="hover:underline">
                        {o.email}
                      </Link>
                    </>
                  )}
                  {view.ecpay.simulatePaid && (
                    <span className="ml-2 rounded-full bg-violet-100 px-2 py-0.5 font-medium text-violet-700">綠界模擬付款（測試用，不是真的收款）</span>
                  )}
                  {view.ecpay.paidAfterCancel && (
                    <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 font-medium text-red-700">
                      ⚠ 訂單取消後才收到付款：請到綠界廠商後台退款，或聯絡顧客
                    </span>
                  )}
                </p>
                <OrderCard
                  order={view}
                  actions={
                    <OrderControls
                      orderId={view.id}
                      status={view.status}
                      trackingNo={view.trackingNo}
                      paymentMethod={view.paymentMethod}
                      paymentStatus={view.paymentStatus}
                      hasEmail={Boolean(o.email)}
                      orderNo={view.orderNo}
                      shipment={{
                        canCreate:
                          isEcpayPayment(view.paymentMethod) &&
                          view.paymentStatus === "paid" &&
                          view.status !== "cancelled" &&
                          Boolean(view.delivery.cvsStoreId) &&
                          !view.logistics.created,
                        created: view.logistics.created,
                      }}
                    />
                  }
                />
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
