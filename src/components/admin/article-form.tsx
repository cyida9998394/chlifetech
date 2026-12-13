"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useRef, useState } from "react";
import { saveArticle, type ArticleResult } from "@/app/admin/articles/actions";
import RichTextEditor from "@/components/admin/rich-text-editor";
import { ARTICLE_STATUSES, type ArticleCategory } from "@/lib/article-categories";
import { IMAGE_ACCEPT } from "@/lib/product-images";
import { uploadProductImage } from "@/lib/upload-image";

const inputClass =
  "rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink outline-none transition-colors focus:border-brand";
const labelClass = "flex flex-col gap-1.5 text-sm font-medium text-ink/80";
const hintClass = "text-xs font-normal text-ink/45";

export type ArticleFormValues = {
  id?: string;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  coverUrl: string;
  content: string;
  references: { title: string; url: string }[];
  author: string;
  publishedDate: string;
  status: string;
  featured: boolean;
  seoTitle: string;
  seoDescription: string;
};

type Ref = { key: number; title: string; url: string };
let nextKey = 1;

// 後台：新增或編輯一篇科技文章
export default function ArticleForm({
  initial,
  categories,
  defaultSlug,
  defaultAuthor,
}: {
  initial?: ArticleFormValues;
  categories: ArticleCategory[];
  // 新文章預設的網址代稱（例如 article-20261213），可以改
  defaultSlug: string;
  defaultAuthor: string;
}) {
  const router = useRouter();
  const [coverUrl, setCoverUrl] = useState(initial?.coverUrl ?? "");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [refs, setRefs] = useState<Ref[]>(() => (initial?.references ?? []).map((r) => ({ ...r, key: nextKey++ })));
  const [seoTitle, setSeoTitle] = useState(initial?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(initial?.seoDescription ?? "");

  const [state, formAction, pending] = useActionState(async (prev: ArticleResult | null, formData: FormData) => {
    const result = await saveArticle(prev, formData);
    // 新文章存好後跳到編輯頁（就可以預覽了）
    if (result.ok && !initial?.id && result.id) router.push(`/admin/articles/${result.id}`);
    else if (result.ok) router.refresh();
    return result;
  }, null);

  async function upload(file: File) {
    setUploadError("");
    setUploading(true);
    const result = await uploadProductImage(file);
    setUploading(false);
    if (result.url) setCoverUrl(result.url);
    else setUploadError(result.error ?? "上傳失敗，請稍後再試。");
    if (fileRef.current) fileRef.current.value = "";
  }

  function patchRef(key: number, values: Partial<Ref>) {
    setRefs((prev) => prev.map((r) => (r.key === key ? { ...r, ...values } : r)));
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => formAction(formData));
      }}
      className="grid gap-6 lg:grid-cols-[1fr_320px]"
    >
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="coverUrl" value={coverUrl} />
      <input type="hidden" name="references" value={JSON.stringify(refs.map(({ title, url }) => ({ title, url })))} />

      <div className="flex flex-col gap-6">
        <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6">
          <label className={labelClass}>
            標題
            <input name="title" required maxLength={100} defaultValue={initial?.title} className={`${inputClass} text-base font-bold`} />
          </label>
          <label className={labelClass}>
            摘要
            <textarea name="excerpt" rows={2} maxLength={300} defaultValue={initial?.excerpt} className={`${inputClass} resize-y`} />
            <span className={hintClass}>顯示在文章卡片上，一兩句話說明這篇在講什麼</span>
          </label>
          <div className={labelClass}>
            <span>內文</span>
            <RichTextEditor name="content" initialHtml={initial?.content ?? ""} placeholder="開始寫文章⋯" />
          </div>
        </section>

        {/* 參考資料 */}
        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-6">
          <div>
            <p className="text-sm font-bold text-ink">參考資料與來源</p>
            <p className={hintClass}>會列在文章最後，網址要以 https:// 開頭</p>
          </div>
          {refs.map((r) => (
            <div key={r.key} className="flex flex-wrap items-center gap-2">
              <input
                value={r.title}
                onChange={(e) => patchRef(r.key, { title: e.target.value })}
                placeholder="資料名稱，例如 IFR 年度機器人報告"
                aria-label="資料名稱"
                maxLength={120}
                className={`${inputClass} min-w-0 flex-1 basis-48`}
              />
              <input
                value={r.url}
                onChange={(e) => patchRef(r.key, { url: e.target.value })}
                placeholder="https://"
                aria-label="網址"
                className={`${inputClass} min-w-0 flex-1 basis-56`}
              />
              <button type="button" onClick={() => setRefs((prev) => prev.filter((x) => x.key !== r.key))} aria-label="移除這筆" className="px-2 text-ink/40 hover:text-red-600">
                ✕
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setRefs((prev) => [...prev, { key: nextKey++, title: "", url: "" }])}
            className="self-start rounded-full border border-brand-navy px-4 py-1.5 text-xs font-medium text-brand-navy transition-colors hover:bg-brand-navy hover:text-white"
          >
            ＋ 新增參考資料
          </button>
        </section>

        {/* SEO */}
        <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6">
          <p className="text-sm font-bold text-ink">SEO 設定</p>
          <label className={labelClass}>
            網址代稱（Slug）
            <span className="flex items-center gap-1 text-sm font-normal text-ink/50">
              /future-tech/
              <input name="slug" required defaultValue={initial?.slug ?? defaultSlug} pattern="[a-z0-9]+(-[a-z0-9]+)*" className={`${inputClass} flex-1`} />
            </span>
            <span className={hintClass}>只能用小寫英文、數字和連字號，例如 humanoid-robots-2026</span>
          </label>
          <label className={labelClass}>
            SEO 標題（選填）
            <input name="seoTitle" maxLength={70} value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className={inputClass} />
            <span className={hintClass}>沒填就用文章標題；搜尋結果大約顯示 30 個中文字（{seoTitle.length}/70）</span>
          </label>
          <label className={labelClass}>
            SEO 描述（選填）
            <textarea
              name="seoDescription"
              rows={2}
              maxLength={160}
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              className={`${inputClass} resize-y`}
            />
            <span className={hintClass}>沒填就用摘要（{seoDescription.length}/160）</span>
          </label>
        </section>
      </div>

      <aside className="flex h-fit flex-col gap-5 lg:sticky lg:top-28">
        <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium text-ink/80">狀態</legend>
            {ARTICLE_STATUSES.map((s) => (
              <label key={s.value} className="flex items-center gap-2 text-sm text-ink">
                <input type="radio" name="status" value={s.value} defaultChecked={(initial?.status ?? "draft") === s.value} className="accent-brand-navy" />
                {s.label}
                <span className={hintClass}>
                  {s.value === "draft" ? "只有後台看得到" : s.value === "published" ? "前台公開" : "從前台拿掉，保留文章"}
                </span>
              </label>
            ))}
          </fieldset>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" name="featured" defaultChecked={initial?.featured ?? false} className="accent-brand-navy" />
            精選文章
            <span className={hintClass}>排在最前面、加上精選標籤</span>
          </label>
          <label className={labelClass}>
            分類
            <select name="category" required defaultValue={initial?.category ?? categories[0]?.slug} className={inputClass}>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            作者
            <input name="author" maxLength={40} defaultValue={initial?.author ?? defaultAuthor} className={inputClass} />
          </label>
          <label className={labelClass}>
            發布日期
            <input name="publishedDate" type="date" defaultValue={initial?.publishedDate} className={inputClass} />
            <span className={hintClass}>空白的話，第一次發布時自動填今天</span>
          </label>
        </section>

        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-6">
          <p className="text-sm font-medium text-ink/80">封面圖片</p>
          <input
            ref={fileRef}
            type="file"
            accept={IMAGE_ACCEPT}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) upload(f);
            }}
          />
          <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-dashed border-line bg-mist">
            {coverUrl ? (
              <Image src={coverUrl} alt="封面預覽" fill unoptimized sizes="320px" className="object-cover" />
            ) : (
              <span className="flex h-full items-center justify-center text-xs text-ink/40">還沒有封面</span>
            )}
          </div>
          <div className="flex gap-3 text-xs">
            <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="font-medium text-brand-navy underline underline-offset-2 disabled:opacity-50">
              {uploading ? "上傳中⋯" : coverUrl ? "更換封面" : "上傳封面"}
            </button>
            {coverUrl && (
              <button type="button" onClick={() => setCoverUrl("")} className="text-ink/45 hover:text-red-600">
                移除
              </button>
            )}
          </div>
          <p className={hintClass}>建議 16:10 的橫式圖片；請使用有商業使用權的圖片</p>
          {uploadError && <p className="text-xs text-red-600">{uploadError}</p>}
        </section>

        <div className="flex flex-col gap-2">
          <button
            type="submit"
            disabled={pending || uploading}
            className="rounded-full bg-brand-navy px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-brand-navy/85 disabled:opacity-60"
          >
            {pending ? "儲存中⋯" : initial?.id ? "儲存" : "新增文章"}
          </button>
          {initial?.id && (
            <a
              href={`/future-tech/${initial.slug}?preview=1`}
              target="_blank"
              rel="noopener"
              className="rounded-full border border-line px-6 py-2.5 text-center text-sm text-ink/70 transition-colors hover:text-ink"
            >
              預覽文章 ↗
            </a>
          )}
          {initial?.id && <p className={`${hintClass} text-center`}>預覽顯示的是最後儲存的內容；草稿也可以預覽</p>}
          {state && <p className={`text-sm ${state.ok ? "text-green-700" : "text-red-600"}`}>{state.message}</p>}
        </div>
      </aside>
    </form>
  );
}
