import "server-only";
import { connectDB } from "@/lib/db";
import { PurchaseModel } from "@/models/purchase";
import { ProductModel } from "@/models/product";

// 採購管理：查詢條件（列表和匯出共用）
// status：pending 待進貨、received 已進貨；by：日期區間看採購日期（purchase）或進貨日期（received）
export type PurchaseQuery = {
  q: string;
  supplier: string;
  from: string;
  to: string;
  status: "" | "pending" | "received";
  by: "purchase" | "received";
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function escapeRegex(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// 網址參數 → 查詢條件（格式不對的就忽略）
export function readPurchaseQuery(params: Record<string, string | string[] | undefined>): PurchaseQuery {
  const str = (key: string) => (typeof params[key] === "string" ? (params[key] as string).trim() : "");
  return {
    q: str("q").slice(0, 50),
    supplier: str("supplier").slice(0, 50),
    from: DATE.test(str("from")) ? str("from") : "",
    to: DATE.test(str("to")) ? str("to") : "",
    status: str("status") === "pending" || str("status") === "received" ? (str("status") as "pending" | "received") : "",
    by: str("by") === "received" ? "received" : "purchase",
  };
}

export function purchaseFilter(query: PurchaseQuery) {
  const filter: Record<string, unknown> = {};
  if (query.q) {
    const re = new RegExp(escapeRegex(query.q), "i");
    filter.$or = [{ itemName: re }, { supplier: re }, { note: re }];
  }
  if (query.supplier) filter.supplier = query.supplier;
  if (query.status === "pending") filter.receivedDate = { $in: ["", null] };
  if (query.status === "received") filter.receivedDate = { $nin: ["", null] };
  // 日期存成 YYYY-MM-DD，可以直接用字串比大小；用進貨日期查時，還沒進貨的不會出現
  if (query.from || query.to) {
    const field = query.by === "received" ? "receivedDate" : "purchaseDate";
    const range = { ...(query.from ? { $gte: query.from } : {}), ...(query.to ? { $lte: query.to } : {}) };
    filter[field] = query.by === "received" ? { ...range, $nin: ["", null] } : range;
  }
  return filter;
}

export async function findPurchases(query: PurchaseQuery, limit = 500) {
  await connectDB();
  return PurchaseModel.find(purchaseFilter(query)).sort({ purchaseDate: -1, createdAt: -1 }).limit(limit).lean();
}

// 表單的提示選單：以前填過的供應商、商品名稱（加上網站上的商品名稱）
export async function purchaseSuggestions() {
  await connectDB();
  const [suppliers, items, products] = await Promise.all([
    PurchaseModel.distinct("supplier"),
    PurchaseModel.distinct("itemName"),
    ProductModel.distinct("name"),
  ]);
  const sortZh = (list: string[]) => [...new Set(list.filter(Boolean))].sort((a, b) => a.localeCompare(b, "zh-Hant"));
  return { suppliers: sortZh(suppliers as string[]), items: sortZh([...(items as string[]), ...(products as string[])]) };
}
