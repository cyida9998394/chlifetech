import { Schema, deleteModel, model, models, type InferSchemaType } from "mongoose";

// 會員購物車裡的一項商品：同一個產品、同一個顏色只會有一筆，數量累加
const cartItemSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    productId: { type: Schema.Types.ObjectId, required: true },
    // 選的顏色名稱；沒有分顏色時是空字串
    variantName: { type: String, default: "" },
    // 款式底下的顏色名稱；沒有分顏色時是空字串
    colorName: { type: String, default: "" },
    // 「自訂」顏色的色碼（#aabbcc）；不是自訂時是空字串
    customColor: { type: String, default: "" },
    // 客製配色（selectionsKey 的字串），沒有客製是空字串；同一款不同配色是不同的一筆
    options: { type: String, default: "" },
    quantity: { type: Number, required: true, min: 1 },
  },
  { timestamps: true },
);
cartItemSchema.index(
  { userId: 1, productId: 1, variantName: 1, colorName: 1, customColor: 1, options: 1 },
  { unique: true, name: "cart_line_unique_v2" },
);

export type CartItem = InferSchemaType<typeof cartItemSchema>;

if (models.CartItem) deleteModel("CartItem");
export const CartItemModel = model<CartItem>("CartItem", cartItemSchema);

// 舊版的唯一索引沒有 options／colorName，會讓同一款不同配色、不同顏色無法分開放進購物車；
// 啟動時刪掉一次（已經沒有就忽略）
const LEGACY_INDEXES = ["userId_1_productId_1_variantName_1_customColor_1", "cart_line_unique"];
const globalForCart = globalThis as unknown as { cartLegacyIndexDropped2?: boolean };
if (!globalForCart.cartLegacyIndexDropped2) {
  globalForCart.cartLegacyIndexDropped2 = true;
  for (const name of LEGACY_INDEXES) CartItemModel.collection.dropIndex(name).catch(() => {});
}
