import { Schema, deleteModel, model, models, type InferSchemaType } from "mongoose";

// 採購記錄：後台「採購管理」新增；先記錄採購（待進貨），貨到了再勾「已進貨」記下進貨日期
const purchaseSchema = new Schema(
  {
    itemName: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    // 單價、金額（新台幣，整數）；金額預設 = 數量 × 單價，可以手動改（例如有折扣）
    unitPrice: { type: Number, required: true, min: 0 },
    amount: { type: Number, required: true, min: 0 },
    // 採購日期 YYYY-MM-DD（台灣日期）
    purchaseDate: { type: String, required: true, index: true },
    // 進貨日期 YYYY-MM-DD；空字串 = 還沒進貨（待進貨）
    receivedDate: { type: String, default: "", index: true },
    supplier: { type: String, required: true, trim: true, index: true },
    note: { type: String, trim: true, default: "" },
    createdBy: { type: String },
    updatedBy: { type: String },
  },
  { timestamps: true },
);

export type Purchase = InferSchemaType<typeof purchaseSchema>;

if (models.Purchase) deleteModel("Purchase");
export const PurchaseModel = model<Purchase>("Purchase", purchaseSchema);
