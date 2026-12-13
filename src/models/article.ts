import { Schema, deleteModel, model, models, type InferSchemaType } from "mongoose";

// 未來科技研究室的科技文章：後台「科技文章管理」新增、編輯
const articleSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    // 網址代稱：/future-tech/{slug}
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    category: { type: String, required: true, index: true },
    excerpt: { type: String, trim: true, default: "" },
    coverUrl: { type: String, trim: true, default: "" },
    // 內文（富文字 HTML，存檔前已清乾淨）
    content: { type: String, default: "" },
    // 參考資料與來源連結
    references: {
      type: [new Schema({ title: { type: String, trim: true, default: "" }, url: { type: String, trim: true, required: true } }, { _id: false })],
      default: [],
    },
    author: { type: String, trim: true, default: "" },
    // 發布日期 YYYY-MM-DD（台灣日期）
    publishedDate: { type: String, default: "", index: true },
    // draft 草稿、published 發布中、unlisted 已下架
    status: { type: String, enum: ["draft", "published", "unlisted"], default: "draft", index: true },
    featured: { type: Boolean, default: false },
    seoTitle: { type: String, trim: true, default: "" },
    seoDescription: { type: String, trim: true, default: "" },
    createdBy: { type: String },
    updatedBy: { type: String },
  },
  { timestamps: true },
);

export type Article = InferSchemaType<typeof articleSchema>;

if (models.Article) deleteModel("Article");
export const ArticleModel = model<Article>("Article", articleSchema);
