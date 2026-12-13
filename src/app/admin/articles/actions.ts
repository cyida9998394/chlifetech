"use server";

import { isValidObjectId } from "mongoose";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { ARTICLE_CATEGORIES_KEY, getArticleCategories } from "@/lib/articles";
import { ARTICLE_STATUSES, isValidSlug, type ArticleCategory, type ArticleStatus } from "@/lib/article-categories";
import { isValidImageUrl, MAX_IMAGE_URL } from "@/lib/product-options";
import { hasRichContent, sanitizeRichText } from "@/lib/rich-text";
import { ArticleModel } from "@/models/article";
import { SettingModel } from "@/models/setting";

export type ArticleResult = { ok: boolean; message: string; id?: string; slug?: string };

const MAX_TITLE = 100;
const MAX_EXCERPT = 300;
const MAX_CONTENT = 200_000;
const MAX_REFS = 20;
const MAX_SEO_TITLE = 70;
const MAX_SEO_DESC = 160;

function revalidateArticles(slug?: string) {
  revalidatePath("/admin/articles");
  revalidatePath("/future-tech");
  if (slug) revalidatePath(`/future-tech/${slug}`);
}

// 參考資料：表單用 JSON 放在隱藏欄位，每筆 {title, url}，網址要是 https
function readReferences(raw: string): { refs: { title: string; url: string }[]; error: string | null } {
  let list: unknown;
  try {
    list = JSON.parse(raw || "[]");
  } catch {
    return { refs: [], error: "參考資料格式不正確，請重新整理後再試。" };
  }
  if (!Array.isArray(list)) return { refs: [], error: "參考資料格式不正確。" };
  const refs = list
    .map((r) => ({ title: String(r?.title ?? "").trim().slice(0, 120), url: String(r?.url ?? "").trim() }))
    .filter((r) => r.title || r.url);
  if (refs.length > MAX_REFS) return { refs: [], error: `參考資料最多 ${MAX_REFS} 筆。` };
  const bad = refs.find((r) => !/^https?:\/\/[^\s]+$/i.test(r.url) || r.url.length > 500);
  if (bad) return { refs: [], error: `參考資料的網址要以 https:// 開頭：「${bad.title || bad.url}」` };
  return { refs, error: null };
}

// 新增或修改文章：有 id 就是修改
export async function saveArticle(_prev: ArticleResult | null, formData: FormData): Promise<ArticleResult> {
  const admin = await requireAdmin();
  const text = (key: string) => String(formData.get(key) ?? "").trim();
  const id = text("id");
  const title = text("title");
  const slug = text("slug").toLowerCase();
  const category = text("category");
  const excerpt = text("excerpt");
  const coverUrl = text("coverUrl");
  const rawContent = String(formData.get("content") ?? "");
  const author = text("author").slice(0, 40);
  const publishedDate = text("publishedDate");
  const status: ArticleStatus = ARTICLE_STATUSES.find((s) => s.value === text("status"))?.value ?? "draft";
  const featured = formData.get("featured") === "on";
  const seoTitle = text("seoTitle");
  const seoDescription = text("seoDescription");

  if (!title || title.length > MAX_TITLE) return { ok: false, message: `請輸入標題（最多 ${MAX_TITLE} 個字）。` };
  if (!isValidSlug(slug)) return { ok: false, message: "網址代稱只能用小寫英文、數字和連字號（-），例如 humanoid-robots-2026。" };
  const categories = await getArticleCategories();
  if (!categories.some((c) => c.slug === category)) return { ok: false, message: "請選擇文章分類。" };
  if (excerpt.length > MAX_EXCERPT) return { ok: false, message: `摘要最多 ${MAX_EXCERPT} 個字。` };
  if (coverUrl && (coverUrl.length > MAX_IMAGE_URL || !isValidImageUrl(coverUrl))) return { ok: false, message: "封面圖片網址不正確。" };
  const content = hasRichContent(rawContent) ? sanitizeRichText(rawContent) : "";
  if (content.length > MAX_CONTENT) return { ok: false, message: "內文太長了，請刪減一些。" };
  if (status === "published" && !content) return { ok: false, message: "發布前請先寫內文。" };
  if (publishedDate && !/^\d{4}-\d{2}-\d{2}$/.test(publishedDate)) return { ok: false, message: "發布日期格式不正確。" };
  if (seoTitle.length > MAX_SEO_TITLE) return { ok: false, message: `SEO 標題最多 ${MAX_SEO_TITLE} 個字。` };
  if (seoDescription.length > MAX_SEO_DESC) return { ok: false, message: `SEO 描述最多 ${MAX_SEO_DESC} 個字。` };
  const { refs, error: refError } = readReferences(String(formData.get("references") ?? ""));
  if (refError) return { ok: false, message: refError };

  // 第一次發布時沒填發布日期，就用今天（台灣日期）
  const today = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const data = {
    title,
    slug,
    category,
    excerpt,
    coverUrl,
    content,
    references: refs,
    author,
    publishedDate: publishedDate || (status === "published" ? today : ""),
    status,
    featured,
    seoTitle,
    seoDescription,
  };

  await connectDB();
  const clash = await ArticleModel.exists({ slug, ...(id && isValidObjectId(id) ? { _id: { $ne: id } } : {}) });
  if (clash) return { ok: false, message: "這個網址代稱已經被其他文章用了，請換一個。" };

  if (id) {
    if (!isValidObjectId(id)) return { ok: false, message: "找不到這篇文章。" };
    const before = await ArticleModel.findById(id, { slug: 1 }).lean();
    if (!before) return { ok: false, message: "找不到這篇文章，可能已被刪除。" };
    await ArticleModel.updateOne({ _id: id }, { $set: { ...data, updatedBy: admin.nickname } });
    revalidateArticles(before.slug);
    revalidateArticles(slug);
    return { ok: true, message: "已儲存。", id, slug };
  }
  const created = await ArticleModel.create({ ...data, createdBy: admin.nickname });
  revalidateArticles(slug);
  return { ok: true, message: "已新增文章。", id: created._id.toString(), slug };
}

export async function deleteArticle(id: string): Promise<ArticleResult> {
  await requireAdmin();
  if (!isValidObjectId(id)) return { ok: false, message: "找不到這篇文章。" };
  await connectDB();
  const removed = await ArticleModel.findByIdAndDelete(id);
  if (!removed) return { ok: false, message: "找不到這篇文章，可能已被刪除。" };
  revalidateArticles(removed.slug);
  return { ok: true, message: "已刪除。" };
}

// 分類管理：整份清單一起存；還有文章在用的分類不能刪
export async function saveArticleCategories(list: ArticleCategory[]): Promise<ArticleResult> {
  const admin = await requireAdmin();
  if (!Array.isArray(list) || list.length === 0) return { ok: false, message: "至少要有一個分類。" };
  if (list.length > 20) return { ok: false, message: "分類最多 20 個。" };
  const cleaned: ArticleCategory[] = [];
  for (const c of list) {
    const slug = String(c?.slug ?? "").trim().toLowerCase();
    const name = String(c?.name ?? "").trim();
    const en = String(c?.en ?? "").trim();
    if (!isValidSlug(slug)) return { ok: false, message: `分類代稱「${slug || "（空白）"}」只能用小寫英文、數字和連字號。` };
    if (!name || name.length > 20) return { ok: false, message: "每個分類都要有中文名稱（最多 20 個字）。" };
    if (en.length > 40) return { ok: false, message: "英文名稱最多 40 個字。" };
    cleaned.push({ slug, name, en });
  }
  if (new Set(cleaned.map((c) => c.slug)).size !== cleaned.length) return { ok: false, message: "分類代稱不能重複。" };

  await connectDB();
  const removedSlugs = (await getArticleCategories()).map((c) => c.slug).filter((s) => !cleaned.some((c) => c.slug === s));
  if (removedSlugs.length > 0) {
    const inUse = await ArticleModel.distinct("category", { category: { $in: removedSlugs } });
    if (inUse.length > 0) return { ok: false, message: `還有文章使用分類「${inUse.join("、")}」，請先把那些文章改到其他分類再刪除。` };
  }
  await SettingModel.updateOne(
    { key: ARTICLE_CATEGORIES_KEY },
    { $set: { value: cleaned, updatedBy: admin.nickname } },
    { upsert: true },
  );
  revalidateArticles();
  return { ok: true, message: "分類已儲存。" };
}
