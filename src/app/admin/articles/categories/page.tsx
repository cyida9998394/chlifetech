import BackLink from "@/components/back-link";
import { requireAdminPage } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getArticleCategories } from "@/lib/articles";
import { ArticleModel } from "@/models/article";
import ArticleCategoryEditor from "@/components/admin/article-category-editor";
import { PageTitle } from "@/components/admin/ui";

// 後台：文章分類管理
export default async function ArticleCategoriesPage() {
  await requireAdminPage();
  await connectDB();
  const [categories, rows] = await Promise.all([
    getArticleCategories(),
    ArticleModel.aggregate<{ _id: string; n: number }>([{ $group: { _id: "$category", n: { $sum: 1 } } }]),
  ]);
  const counts = Object.fromEntries(rows.map((r) => [r._id, r.n]));
  return (
    <>
      <BackLink href="/admin/articles">回科技文章管理</BackLink>
      <div className="mt-4">
        <PageTitle title="文章分類管理" desc="前台文章區的分類按鈕會照這裡的順序排。已經有文章的分類不能刪除，代稱也不能改。" />
      </div>
      <div className="max-w-3xl">
        <ArticleCategoryEditor initial={categories} counts={counts} />
      </div>
    </>
  );
}
