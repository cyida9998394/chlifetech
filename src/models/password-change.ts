import { Schema, deleteModel, model, models, type InferSchemaType } from "mongoose";

// 會員登入後修改密碼的驗證碼：先確認目前密碼才寄出，驗證碼通過後才能設定新密碼
// 改好密碼或過期後就會刪除
const passwordChangeSchema = new Schema({
  userId: { type: String, required: true, unique: true },
  codeHash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  // 驗證碼通過後設為 true，才允許設定新密碼
  verified: { type: Boolean, default: false },
  lastSentAt: { type: Date, required: true },
  // MongoDB 會在這個時間之後自動刪除這筆資料
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

export type PasswordChange = InferSchemaType<typeof passwordChangeSchema>;

if (models.PasswordChange) deleteModel("PasswordChange");
export const PasswordChangeModel = model<PasswordChange>("PasswordChange", passwordChangeSchema);
