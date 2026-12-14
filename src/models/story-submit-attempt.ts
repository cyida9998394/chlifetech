import { Schema, deleteModel, model, models, type InferSchemaType } from "mongoose";

// 投稿速率限制用：只存「來源」的雜湊代碼（無法反推出 IP），24 小時後自動刪除
const storySubmitAttemptSchema = new Schema({
  sourceHash: { type: String, required: true, index: true },
  // submit：投稿；edit：用修改連結讀取或修改
  kind: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 },
});

export type StorySubmitAttempt = InferSchemaType<typeof storySubmitAttemptSchema>;

if (models.StorySubmitAttempt) deleteModel("StorySubmitAttempt");
export const StorySubmitAttemptModel = model<StorySubmitAttempt>("StorySubmitAttempt", storySubmitAttemptSchema);
