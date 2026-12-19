import "server-only";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { CartItemModel } from "@/models/cart-item";
import { ProductModel } from "@/models/product";
import { channelsOf, purchaseModeOf } from "@/lib/product-options";
import {
  isPaletteKey,
  normalizeSelections,
  parseSelectionsKey,
  selectionsKey,
  selectionsLabel,
  surchargeOf,
  type CustomPart,
} from "@/lib/custom-colors";

// 一次最多買幾個（也受庫存限制）
export const MAX_CART_QUANTITY = 10;

type ProductLike = {
  status?: string | null;
  purchaseMode?: string | null;
  channels?: string[] | null;
  price: number;
  stock: number;
  variants?:
    | {
        name: string;
        stock: number;
        imageUrl?: string | null;
        customParts?: CustomPartLike[] | null;
        colors?: { name: string; stock: number; imageUrl?: string | null }[] | null;
      }[]
    | null;
  colorCustom?: { enabled?: boolean | null; twoToneSurcharge?: number | null; orderable?: boolean | null } | null;
};

type CustomPartLike = { label: string; palette: string; maskUrl?: string | null; lift?: number | null };

// 這個產品、這個款式可以換色的部位（產品沒開客製配色就是空的）
export function customPartsOf(p: ProductLike, variantName: string): CustomPart[] {
  if (!p.colorCustom?.enabled) return [];
  const variant = (p.variants ?? []).find((v) => v.name === variantName);
  return (variant?.customParts ?? []).flatMap((part) =>
    isPaletteKey(part.palette) ? [{ label: part.label, palette: part.palette, maskUrl: part.maskUrl ?? "", lift: part.lift ?? 1 }] : [],
  );
}

// 客製配色 → 存進購物車的字串、顯示文字、每件加價；選的顏色不合法回傳 error
export function resolveOptions(p: ProductLike, variantName: string, input: Record<string, string> | null | undefined) {
  const parts = customPartsOf(p, variantName);
  if (parts.length === 0) {
    const hasInput = Object.values(input ?? {}).some(Boolean);
    return hasInput
      ? { key: "", label: "", surcharge: 0, error: "這個款式沒有開放客製配色。" }
      : { key: "", label: "", surcharge: 0, error: null };
  }
  const { selections, error } = normalizeSelections(parts, input);
  if (error) return { key: "", label: "", surcharge: 0, error };
  // 後台還沒開放客製款下單：可以配色看效果，但不能加入購物車
  if (selections.length > 0 && !p.colorCustom?.orderable) {
    return { key: "", label: "", surcharge: 0, error: "客製款目前尚未開放訂購，敬請期待。" };
  }
  return {
    key: selectionsKey(selections),
    label: selectionsLabel(selections),
    surcharge: surchargeOf(parts, selections, p.colorCustom?.twoToneSurcharge ?? 0),
    error: null,
  };
}

// 這個產品（和顏色、款式底下的顏色）現在可以買幾個；0 = 不能買
export function availableStock(p: ProductLike, variantName: string, colorName = "") {
  if (p.status !== "published" || !channelsOf(p).includes("website") || p.price <= 0) return 0;
  if (purchaseModeOf(p) === "shopee") return 0;
  const variants = p.variants ?? [];
  if (variants.length === 0) return variantName || colorName ? 0 : p.stock;
  const variant = variants.find((v) => v.name === variantName);
  if (!variant) return 0;
  const colors = variant.colors ?? [];
  // 款式有分顏色就一定要選顏色；沒分顏色就不能帶顏色
  if (colors.length === 0) return colorName ? 0 : variant.stock;
  return colors.find((c) => c.name === colorName)?.stock ?? 0;
}

// 客製款（有選配色）接單製作：只要商品可以在官網買就能下單，不看庫存
export function madeToOrderStock(p: ProductLike) {
  if (p.status !== "published" || !channelsOf(p).includes("website") || p.price <= 0) return 0;
  if (purchaseModeOf(p) === "shopee") return 0;
  return MAX_CART_QUANTITY;
}

export type CartLine = {
  id: string;
  productId: string;
  productNo: string;
  name: string;
  imageUrl: string;
  variantName: string;
  // 款式底下的顏色；沒有分顏色時是空字串
  colorName: string;
  customColor: string;
  // 客製配色：購物車裡存的字串、顯示文字、每件加價（已含在 price 裡）
  optionsKey: string;
  options: string;
  optionsSurcharge: number;
  price: number;
  quantity: number;
  // 現在最多可以買幾個；比數量少表示庫存不夠或已下架
  available: number;
  shopeeUrl: string | null;
};

// 會員購物車的內容，和最新的產品資料（價格、庫存、圖片）合在一起
export async function getCartLines(userId: string): Promise<CartLine[]> {
  await connectDB();
  const items = await CartItemModel.find({ userId }).sort({ createdAt: 1 }).lean();
  const products = await ProductModel.find({ _id: { $in: items.map((i) => i.productId) } }).lean();
  const byId = new Map(products.map((p) => [p._id.toString(), p]));

  return items.flatMap((item) => {
    const p = byId.get(item.productId.toString());
    if (!p) return []; // 產品被刪除了
    const variant = (p.variants ?? []).find((v) => v.name === item.variantName);
    // 用最新的產品設定重新檢查配色和加價；設定改了、顏色已經不能選的話就不能結帳
    const selections = parseSelectionsKey(item.options);
    const resolved = resolveOptions(p, item.variantName ?? "", Object.fromEntries(selections.map((s) => [s.part, s.color])));
    const optionsValid = !resolved.error && resolved.key === (item.options ?? "");
    return [
      {
        id: item._id.toString(),
        productId: p._id.toString(),
        productNo: p.productNo ?? "",
        name: p.name,
        imageUrl:
          (variant?.colors ?? []).find((c) => c.name === item.colorName)?.imageUrl || variant?.imageUrl || p.imageUrl || "",
        variantName: item.variantName ?? "",
        colorName: item.colorName ?? "",
        customColor: item.customColor ?? "",
        optionsKey: item.options ?? "",
        options: optionsValid ? resolved.label : selectionsLabel(selections),
        optionsSurcharge: optionsValid ? resolved.surcharge : 0,
        price: p.price + (optionsValid ? resolved.surcharge : 0),
        quantity: item.quantity,
        // 自訂顏色不對應任何一個顏色，用產品的總庫存計算
        available: !optionsValid
          ? 0
          : item.options
            ? madeToOrderStock(p)
            : Math.min(
                item.customColor ? availableStock({ ...p, variants: [] }, "") : availableStock(p, item.variantName ?? "", item.colorName ?? ""),
                MAX_CART_QUANTITY,
              ),
        shopeeUrl: channelsOf(p).includes("shopee") && p.shopeeUrl ? p.shopeeUrl : null,
      },
    ];
  });
}

export async function cartCount(userId: string) {
  await connectDB();
  const [row] = await CartItemModel.aggregate<{ total: number }>([
    { $match: { userId: new Types.ObjectId(userId) } },
    { $group: { _id: null, total: { $sum: "$quantity" } } },
  ]);
  return row?.total ?? 0;
}
