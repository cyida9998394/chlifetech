import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getArticleCategories } from "@/lib/articles";
import { ARTICLE_STATUSES, articleStatusLabel } from "@/lib/article-categories";
import { ArticleModel } from "@/models/article";
import DeleteArticleButton from "@/components/admin/delete-article-button";
import { EmptyRow, PageTitle, Table, Td } from "@/components/admin/ui";

const fieldClass = "rounded-full border border-line bg-white px-4 py-2 text-sm outline-none focus:border-ink";
const STATUS_BADGE: Record<string, string> = {
  draft: "bg-mist text-ink/60",
  published: "bg-green-50 text-green-700",
  unlisted: "bg-amber-50 text-amber-700",
};

function escapeRegex(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// 後台：科技文章管理（未來科技研究室的文章）
export default async function AdminArticlesPage({ searchParams }: PageProps<"/admin/articles">) {
  await requireAdminPage();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 50) : "";
  const status = ARTICLE_STATUSES.find((s) => s.value === params.status)?.value ?? "";
  const categories = await getArticleCategories();
  const category = categories.find((c) => c.slug === params.category)?.slug ?? "";

  const filter: Record<string, unknown> = {};
  if (q) {
    const re = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ title: re }, { slug: re }, { excerpt: re }, { author: re }];
  }
  if (status) filter.status = status;
  if (category) filter.category = category;

  await connectDB();
  const articles = await ArticleModel.find(filter, { content: 0 }).sort({ updatedAt: -1 }).limit(300).lean();
  const nameOf = (slug: string) => categories.find((c) => c.slug === slug)?.name ?? slug;

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageTitle title="科技文章管理" desc="未來科技研究室（/future-tech）的文章。發布中的文章會出現在前台。" />
        <div className="flex gap-2">
          <Link href="/admin/articles/categories" className="rounded-full border border-line bg-white px-4 py-2 text-sm text-ink/70 hover:text-ink">
            分類管理
          </Link>
          <Link href="/admin/articles/new" className="rounded-full bg-brand-navy px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-navy/85">
            ＋ 新增文章
          </Link>
        </div>
      </div>

      <form className="mb-5 flex flex-wrap items-center gap-3">
        <input name="q" defaultValue={q} placeholder="搜尋標題、代稱、摘要、作者" className={`${fieldClass} w-64`} />
        <select name="status" defaultValue={status} className={fieldClass}>
          <option value="">全部狀態</option>
          {ARTICLE_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <select name="category" defaultValue={category} className={fieldClass}>
          <option value="">全部分類</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <button className="rounded-full bg-ink px-5 py-2 text-sm font-medium text-white hover:bg-ink/85">搜尋</button>
        {(q || status || category) && (
          <Link href="/admin/articles" className="text-sm text-ink/50 underline underline-offset-4">
            清除
          </Link>
        )}
      </form>

      <Table head={["標題", "分類", "狀態", "作者", "發布日期", ""]}>
        {articles.length === 0 && <EmptyRow colSpan={6} text="還沒有文章，按右上角「＋ 新增文章」開始寫" />}
        {articles.map((a) => {
          const id = a._id.toString();
          return (
            <tr key={id}>
              <Td align="left">
                <Link href={`/admin/articles/${id}`} className="font-medium text-ink hover:underline">
                  {a.title}
                </Link>
                {a.featured && <span className="ml-2 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand-navy">精選</span>}
                <span className="block text-xs text-ink/40">/future-tech/{a.slug}</span>
              </Td>
              <Td>{nameOf(a.category)}</Td>
              <Td>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[a.status ?? "draft"]}`}>{articleStatusLabel(a.status)}</span>
              </Td>
              <Td>{a.author || "—"}</Td>
              <Td className="tabular-nums">{a.publishedDate || "—"}</Td>
              <Td>
                <div className="flex items-center justify-center gap-4">
                  <Link href={`/admin/articles/${id}`} className="text-sm font-medium text-ink hover:underline">
                    編輯
                  </Link>
                  <a href={`/future-tech/${a.slug}?preview=1`} target="_blank" rel="noopener" className="text-sm text-ink/60 hover:underline">
                    預覽
                  </a>
                  <DeleteArticleButton id={id} title={a.title} />
                </div>
              </Td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}
