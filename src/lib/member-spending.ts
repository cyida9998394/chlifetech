import "server-only";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { OrderModel } from "@/models/order";

// 會員的消費統計：訂單數、累計消費（都不算已取消）、最近下單時間、已取消筆數
export type MemberSpending = { orders: number; total: number; lastOrderAt: Date | null; cancelled: number };

export const EMPTY_SPENDING: MemberSpending = { orders: 0, total: 0, lastOrderAt: null, cancelled: 0 };

export async function getSpendingByUser(userIds: string[]): Promise<Map<string, MemberSpending>> {
  const result = new Map<string, MemberSpending>();
  const ids = userIds.filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id));
  if (ids.length === 0) return result;
  await connectDB();
  const rows = await OrderModel.aggregate<{
    _id: Types.ObjectId;
    orders: number;
    total: number;
    lastOrderAt: Date | null;
    cancelled: number;
  }>([
    { $match: { userId: { $in: ids } } },
    {
      $group: {
        _id: "$userId",
        orders: { $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 0, 1] } },
        total: { $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 0, "$total"] } },
        lastOrderAt: { $max: { $cond: [{ $eq: ["$status", "cancelled"] }, null, "$createdAt"] } },
        cancelled: { $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] } },
      },
    },
  ]);
  for (const r of rows) {
    result.set(r._id.toString(), { orders: r.orders, total: r.total, lastOrderAt: r.lastOrderAt, cancelled: r.cancelled });
  }
  return result;
}
