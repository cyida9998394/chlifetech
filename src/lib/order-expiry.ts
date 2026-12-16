import "server-only";
import { connectDB } from "@/lib/db";
import { restoreStock, stockLineOf } from "@/lib/orders";
import { OrderModel } from "@/models/order";

// 綠界付款逾期沒付：自動取消訂單並補回庫存
// 會在「我的訂單」、後台訂單頁打開時順便檢查，另外每天由排程（/api/cron/expire-orders）檢查一次
export async function expireUnpaidOrders(now = new Date()) {
  await connectDB();
  const due = await OrderModel.find(
    { status: "pending", paymentStatus: "unpaid", payExpireAt: { $lte: now } },
    { _id: 1 },
  )
    .limit(200)
    .lean();
  let cancelled = 0;
  for (const { _id } of due) {
    // 條件更新：同時收到付款通知或被管理者改狀態時，不會重複處理
    const order = await OrderModel.findOneAndUpdate(
      { _id, status: "pending", paymentStatus: "unpaid", payExpireAt: { $lte: now } },
      {
        $set: { status: "cancelled" },
        $unset: { payExpireAt: 1 },
        $push: { statusHistory: { status: "cancelled", by: "系統（逾期未付款）" } },
      },
    );
    if (!order) continue;
    if (order.stockDeducted !== false) await restoreStock(order.items.map(stockLineOf));
    cancelled++;
  }
  return cancelled;
}
