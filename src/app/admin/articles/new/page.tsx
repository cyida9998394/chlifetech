import { Types } from "mongoose";
import BackLink from "@/components/back-link";
import { taipeiDate } from "@/lib/order-report";
import { requireAdminPage } from "@/lib/auth";
import { getArticleCategories } from "@/lib/articles";
import ArticleForm from "@/components/admin/article-form";
import { PageTitle } from "@/components/admin/ui";

export default async function NewArticlePage() {
  const admin = await requireAdminPage();
  const day = taipeiDate(new Date()).replace(/-/g, "");
  return (
    <>
      <BackLink href="/admin/articles">回科技文章管理</BackLink>
      <div className="mt-4">
        <PageTitle title="新增文章" desc="先存成草稿，確認沒問題再發布。存檔後就可以預覽。" />
      </div>
      <ArticleForm
        categories={await getArticleCategories()}
        defaultSlug={`article-${day}-${new Types.ObjectId().toString().slice(-5)}`}
        defaultAuthor={admin.nickname}
      />
    </>
  );
}
