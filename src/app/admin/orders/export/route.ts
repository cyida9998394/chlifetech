import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { itemsCsv, ordersCsv, taipeiDayStart } from "@/lib/order-report";
import { OrderModel } from "@/models/order";

const MAX_RANGE_DAYS = 366;

// 後台匯出訂單報表（CSV）：/admin/orders/export?type=orders|items&from=YYYY-MM-DD&to=YYYY-MM-DD&by=created|paid&cancelled=1
export async function GET(request: Request) {
  const me = await getCurrentUser();
  if (me?.role !== "admin") return new Response("沒有權限", { status: 403 });

  const url = new URL(request.url);
  const type = url.searchParams.get("type") === "items" ? "items" : "orders";
  const by = url.searchParams.get("by") === "paid" ? "paid" : "created";
  const includeCancelled = url.searchParams.get("cancelled") === "1";
  const fromText = url.searchParams.get("from") ?? "";
  const toText = url.searchParams.get("to") ?? "";
  const from = taipeiDayStart(fromText);
  const toStart = taipeiDayStart(toText);
  if (!from || !toStart) return new Response("請選擇正確的起訖日期。", { status: 400 });
  // 結束日當天也要包含：到隔天 00:00 為止
  const to = new Date(toStart.getTime() + 24 * 60 * 60 * 1000);
  if (to <= from) return new Response("結束日期不能早於開始日期。", { status: 400 });
  if (to.getTime() - from.getTime() > MAX_RANGE_DAYS * 24 * 60 * 60 * 1000) {
    return new Response(`一次最多匯出 ${MAX_RANGE_DAYS} 天。`, { status: 400 });
  }

  const filter: Record<string, unknown> =
    by === "paid" ? { paymentStatus: "paid", paidAt: { $gte: from, $lt: to } } : { createdAt: { $gte: from, $lt: to } };
  if (!includeCancelled) filter.status = { $ne: "cancelled" };

  await connectDB();
  const orders = await OrderModel.find(filter).sort({ createdAt: 1 }).lean();
  const csv = type === "items" ? itemsCsv(orders) : ordersCsv(orders);

  const name = `${type === "items" ? "商品明細" : "訂單總表"}_${fromText}_${toText}.csv`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="orders-${type}-${fromText}-${toText}.csv"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "no-store",
    },
  });
}
