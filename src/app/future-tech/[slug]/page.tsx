import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getArticleBySlug, getArticleCategories } from "@/lib/articles";
import { articleStatusLabel } from "@/lib/article-categories";
import { sanitizeRichText } from "@/lib/rich-text";
import Particles from "@/components/future-tech/particles";

// 管理者在網址加 ?preview=1 可以看草稿、已下架的文章（伺服器端檢查身分）
async function loadArticle(slug: string, preview: boolean) {
  const me = preview ? await getCurrentUser() : null;
  const isPreview = me?.role === "admin";
  const article = await getArticleBySlug(slug, isPreview);
  return { article, isPreview };
}

export async function generateMetadata({ params, searchParams }: PageProps<"/future-tech/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { preview } = await searchParams;
  const { article } = await loadArticle(slug, preview === "1");
  if (!article) return { title: "找不到文章｜承禾未來科技研究室" };
  const title = `${article.seoTitle || article.title}｜承禾未來科技研究室`;
  const description = article.seoDescription || article.excerpt || undefined;
  return {
    title,
    description,
    alternates: { canonical: `/future-tech/${article.slug}` },
    // 不是發布中的文章（預覽）不要被搜尋引擎收錄
    robots: article.status === "published" ? undefined : { index: false, follow: false },
    openGraph: {
      type: "article",
      siteName: "CH LIFE TECH 承禾生活科技",
      title,
      description,
      url: `/future-tech/${article.slug}`,
      images: article.coverUrl ? [{ url: article.coverUrl, alt: article.title }] : undefined,
      publishedTime: article.publishedDate || undefined,
    },
  };
}

export default async function ArticlePage({ params, searchParams }: PageProps<"/future-tech/[slug]">) {
  const { slug } = await params;
  const { preview } = await searchParams;
  const { article, isPreview } = await loadArticle(slug, preview === "1");
  if (!article) notFound();
  const categories = await getArticleCategories();
  const category = categories.find((c) => c.slug === article.category);
  // 存檔時已經清過，顯示前再清一次多一層保險
  const html = sanitizeRichText(article.content ?? "");

  return (
    <div className="ft-page min-h-screen">
      {isPreview && article.status !== "published" && (
        <p className="bg-amber-100 px-6 py-2 text-center text-sm font-medium text-amber-900">
          預覽模式：這篇文章目前是「{articleStatusLabel(article.status)}」，一般訪客看不到
        </p>
      )}
      <header className="relative overflow-hidden px-6 pt-14 pb-12 lg:px-10">
        <div aria-hidden className="absolute inset-0 overflow-hidden">
          <div className="ft-grid" />
          <div className="ft-glow top-[-30%] left-1/2 h-[360px] w-[620px] -translate-x-1/2 bg-[#3a78ad]/35" />
        </div>
        <Particles count={18} seed={11} />
        <div className="relative mx-auto max-w-3xl">
          <Link href="/future-tech#articles" className="text-sm text-white/50 hover:text-white">
            ← 回未來科技研究室
          </Link>
          {category && (
            <Link href={`/future-tech?cat=${category.slug}#articles`} className="mt-6 block text-xs font-semibold tracking-[0.3em] text-[#8fd3ff]">
              {category.name.toUpperCase()}・{category.en.toUpperCase()}
            </Link>
          )}
          <h1 className="mt-3 text-3xl leading-tight font-black text-white sm:text-4xl">{article.title}</h1>
          {article.excerpt && <p className="mt-4 text-lg leading-relaxed text-white/65">{article.excerpt}</p>}
          <p className="mt-5 text-sm text-white/45">{[article.author, article.publishedDate].filter(Boolean).join("・")}</p>
        </div>
      </header>

      <article className="px-6 pb-24 lg:px-10">
        <div className="mx-auto max-w-3xl">
          {article.coverUrl && (
            <div className="relative mb-10 aspect-[16/9] overflow-hidden rounded-3xl border border-white/10">
              <Image src={article.coverUrl} alt={article.title} fill priority sizes="(min-width: 768px) 768px, 100vw" className="object-cover" />
            </div>
          )}
          {/* 內文用白底閱讀區，長文章比較好讀 */}
          <div className="rounded-3xl bg-white px-6 py-10 text-ink sm:px-12">
            <div className="rich-text" dangerouslySetInnerHTML={{ __html: html }} />
            {(article.references ?? []).length > 0 && (
              <section className="mt-12 border-t border-line pt-6">
                <h2 className="text-base font-bold text-ink">參考資料與來源</h2>
                <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-ink/70">
                  {(article.references ?? []).map((r, i) => (
                    <li key={i}>
                      <a href={r.url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-brand-navy underline underline-offset-2">
                        {r.title || r.url}
                      </a>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}
