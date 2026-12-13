import "server-only";
import { cache } from "react";
import { connectDB } from "@/lib/db";
import { ArticleModel } from "@/models/article";
import { SettingModel } from "@/models/setting";
import { DEFAULT_ARTICLE_CATEGORIES, type ArticleCategory } from "@/lib/article-categories";

export const ARTICLE_CATEGORIES_KEY = "articleCategories";

// 文章分類：後台改過就用改過的，否則用預設的六個
export const getArticleCategories = cache(async (): Promise<ArticleCategory[]> => {
  await connectDB();
  const row = await SettingModel.findOne({ key: ARTICLE_CATEGORIES_KEY }).lean();
  const list = row?.value;
  if (!Array.isArray(list) || list.length === 0) return DEFAULT_ARTICLE_CATEGORIES;
  return list.filter((c) => c && typeof c.slug === "string" && typeof c.name === "string") as ArticleCategory[];
});

// 前台文章卡片用的資料
export type ArticleCard = {
  slug: string;
  title: string;
  excerpt: string;
  coverUrl: string;
  category: string;
  author: string;
  publishedDate: string;
  featured: boolean;
};

export async function getPublishedArticles(): Promise<ArticleCard[]> {
  await connectDB();
  const rows = await ArticleModel.find(
    { status: "published" },
    { slug: 1, title: 1, excerpt: 1, coverUrl: 1, category: 1, author: 1, publishedDate: 1, featured: 1 },
  )
    .sort({ featured: -1, publishedDate: -1, createdAt: -1 })
    .limit(200)
    .lean();
  return rows.map((a) => ({
    slug: a.slug,
    title: a.title,
    excerpt: a.excerpt ?? "",
    coverUrl: a.coverUrl ?? "",
    category: a.category,
    author: a.author ?? "",
    publishedDate: a.publishedDate ?? "",
    featured: a.featured ?? false,
  }));
}

// 文章詳情：一般訪客只看得到發布中的；管理者預覽可以看草稿和下架的
export const getArticleBySlug = cache(async (slug: string, includeHidden = false) => {
  await connectDB();
  return ArticleModel.findOne({ slug: slug.toLowerCase(), ...(includeHidden ? {} : { status: "published" }) }).lean();
});
