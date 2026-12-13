import { getCurrentUser } from "@/lib/auth";
import { csvResponse, toCsv } from "@/lib/csv";
import { findPurchases, readPurchaseQuery } from "@/lib/purchases";
import { taipeiDate } from "@/lib/order-report";

// 後台匯出採購報表（CSV），查詢條件跟列表一樣：?q=&supplier=&from=&to=
export async function GET(request: Request) {
  const me = await getCurrentUser();
  if (me?.role !== "admin") return new Response("沒有權限", { status: 403 });

  const url = new URL(request.url);
  const query = readPurchaseQuery(Object.fromEntries(url.searchParams));
  const purchases = await findPurchases(query, 50_000);
  // 報表照採購日期由舊到新
  purchases.reverse();

  const head = ["採購日期", "進貨日期", "狀態", "商品名稱", "供應商", "數量", "單價", "金額", "備註", "建立者"];
  const rows = purchases.map((p) => [
    p.purchaseDate,
    p.receivedDate ?? "",
    p.receivedDate ? "已進貨" : "待進貨",
    p.itemName,
    p.supplier,
    p.quantity,
    p.unitPrice,
    p.amount,
    p.note ?? "",
    p.createdBy ?? "",
  ]);
  const totalQty = purchases.reduce((s, p) => s + p.quantity, 0);
  const totalAmount = purchases.reduce((s, p) => s + p.amount, 0);
  const footer = [`合計（${purchases.length} 筆）`, "", "", "", "", totalQty, "", totalAmount, "", ""];

  const range = query.from || query.to ? `${query.from || "最早"}_${query.to || "最新"}` : taipeiDate(new Date());
  return csvResponse(toCsv([head, ...rows, footer]), `purchases-${range}.csv`, `採購報表_${range}.csv`);
}
