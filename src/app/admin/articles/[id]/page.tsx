import { isValidObjectId } from "mongoose";
import { notFound } from "next/navigation";
import BackLink from "@/components/back-link";
import { requireAdminPage } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getArticleCategories } from "@/lib/articles";
import { ArticleModel } from "@/models/article";
import ArticleForm from "@/components/admin/article-form";
import DeleteArticleButton from "@/components/admin/delete-article-button";
import { PageTitle, formatDate } from "@/components/admin/ui";

export default async function EditArticlePage({ params }: PageProps<"/admin/articles/[id]">) {
  const admin = await requireAdminPage();
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  await connectDB();
  const a = await ArticleModel.findById(id).lean();
  if (!a) notFound();

  return (
    <>
      <BackLink href="/admin/articles">回科技文章管理</BackLink>
      <div className="mt-4">
        <PageTitle
          title="編輯文章"
          desc={`由 ${a.createdBy ?? "—"} 於 ${formatDate(a.createdAt)} 建立${a.updatedBy ? `・最後由 ${a.updatedBy} 於 ${formatDate(a.updatedAt)} 修改` : ""}`}
        />
      </div>
      <ArticleForm
        categories={await getArticleCategories()}
        defaultSlug={a.slug}
        defaultAuthor={admin.nickname}
        initial={{
          id,
          title: a.title,
          slug: a.slug,
          category: a.category,
          excerpt: a.excerpt ?? "",
          coverUrl: a.coverUrl ?? "",
          content: a.content ?? "",
          references: (a.references ?? []).map((r) => ({ title: r.title ?? "", url: r.url })),
          author: a.author ?? "",
          publishedDate: a.publishedDate ?? "",
          status: a.status ?? "draft",
          featured: a.featured ?? false,
          seoTitle: a.seoTitle ?? "",
          seoDescription: a.seoDescription ?? "",
        }}
      />
      <div className="mt-6 max-w-md rounded-2xl border border-red-200 bg-white p-6">
        <p className="text-sm font-bold text-ink">刪除文章</p>
        <p className="mt-1 mb-4 text-xs text-ink/50">刪除後無法復原。只是暫時不公開的話，建議改成「已下架」。</p>
        <DeleteArticleButton id={id} title={a.title} redirectTo="/admin/articles" />
      </div>
    </>
  );
}
