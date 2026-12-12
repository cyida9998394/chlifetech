import { Schema, deleteModel, model, models, type InferSchemaType } from "mongoose";

// 管理者取消訂單用的驗證碼，每位管理者同時只會有一組
const orderCancelConfirmationSchema = new Schema({
  adminId: { type: String, required: true, unique: true },
  orderId: { type: String, required: true },
  codeHash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  lastSentAt: { type: Date, required: true },
  // MongoDB 會在這個時間之後自動刪除這筆資料
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

export type OrderCancelConfirmation = InferSchemaType<typeof orderCancelConfirmationSchema>;

if (models.OrderCancelConfirmation) deleteModel("OrderCancelConfirmation");
export const OrderCancelConfirmationModel = model<OrderCancelConfirmation>(
  "OrderCancelConfirmation",
  orderCancelConfirmationSchema,
);
