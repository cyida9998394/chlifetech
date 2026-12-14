import { Schema, deleteModel, model, models, type InferSchemaType } from "mongoose";
import { STORY_INDUSTRIES, STORY_STATUSES } from "@/lib/workplace-story-options";

// 職場鬼故事匿名投稿（集合名稱 workplace_story_submissions）
// 不存姓名、Email、IP；投稿者用「修改連結」裡的密鑰修改自己的投稿，資料庫只存密鑰的雜湊值
const workplaceStorySchema = new Schema(
  {
    // 投稿編號（流水號）
    storyNo: { type: Number, required: true, unique: true },
    industry: { type: String, enum: ["", ...STORY_INDUSTRIES.map((i) => i.value)], default: "" },
    // 職業選「其他」時填的文字（選填）
    industryOther: { type: String, default: "" },
    storyContent: { type: String, required: true },

    // 授權紀錄：同意的版本、當時的全文、同意時間（和投稿一起保存）
    consentAccepted: { type: Boolean, required: true },
    consentVersion: { type: String, required: true },
    consentText: { type: String, required: true },
    consentAcceptedAt: { type: Date, required: true },

    status: { type: String, enum: STORY_STATUSES.map((s) => s.value), default: "pending", index: true },
    adminNotes: { type: String, default: "" },
    episodeNumber: { type: String, default: "" },
    youtubeUrl: { type: String, default: "" },

    // 前台公開展示：管理員勾選後才會出現在 /stories；公開的是 publicContent（可以先刪掉可識別的細節）
    isPublic: { type: Boolean, default: false, index: true },
    publicContent: { type: String, default: "" },
    publishedAt: { type: Date },

    // 投稿者修改用的密鑰雜湊（SHA-256），沒有密鑰就無法修改
    editTokenHash: { type: String, required: true, unique: true, select: false },
    // 投稿者最後修改時間
    editedAt: { type: Date },

    // 「不採用」後自動刪除的時間（MongoDB TTL 到期自動刪除）；其他狀態為空，不會自動刪除
    purgeAt: { type: Date },
    updatedBy: { type: String },
  },
  { timestamps: true, collection: "workplace_story_submissions" },
);

workplaceStorySchema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });
workplaceStorySchema.index({ createdAt: -1 });

export type WorkplaceStory = InferSchemaType<typeof workplaceStorySchema>;

if (models.WorkplaceStory) deleteModel("WorkplaceStory");
export const WorkplaceStoryModel = model<WorkplaceStory>("WorkplaceStory", workplaceStorySchema);
