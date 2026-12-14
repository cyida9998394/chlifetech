import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { requireAdminPage } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { WorkplaceStoryModel } from "@/models/workplace-story";
import { industryLabel, storyNoLabel } from "@/lib/workplace-story-options";
import { taipeiDate } from "@/lib/order-report";
import StoryStatusBadge from "@/components/admin/story-status-badge";
import StoryManageForm from "@/components/admin/story-manage-form";
import DeleteStoryButton from "@/components/admin/delete-story-button";

const dateTime = (d?: Date | null) =>
  d ? d.toLocaleString("zh-TW", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }) : "—";

// 後台：單篇投稿（完整內容、授權紀錄、管理）
export default async function AdminStoryPage({ params }: PageProps<"/admin/stories/[id]">) {
  await requireAdminPage();
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  await connectDB();
  const s = await WorkplaceStoryModel.findById(id).lean();
  if (!s) notFound();
  const no = storyNoLabel(s.storyNo);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/stories" className="text-sm text-ink/60 hover:text-ink">
          ← 回投稿列表
        </Link>
        <DeleteStoryButton id={id} no={no} redirectTo="/admin/stories" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="flex flex-col gap-6">
          <section className="rounded-2xl border border-line bg-white p-6">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-mono text-xl font-black text-ink">投稿 {no}</h2>
              <StoryStatusBadge status={s.status} />
              {s.isPublic && <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">前台公開中</span>}
            </div>
            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-ink/55">
              <div>
                <dt className="inline">投稿時間：</dt>
                <dd className="inline tabular-nums">{dateTime(s.createdAt)}</dd>
              </div>
              <div>
                <dt className="inline">職業／產業：</dt>
                <dd className="inline">{industryLabel(s.industry, s.industryOther)}</dd>
              </div>
              {s.editedAt && (
                <div>
                  <dt className="inline">投稿者最後修改：</dt>
                  <dd className="inline tabular-nums">{dateTime(s.editedAt)}</dd>
                </div>
              )}
            </dl>
            {s.purgeAt && (
              <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                這篇投稿標為「不採用」，將在 {taipeiDate(s.purgeAt)} 自動刪除。改回其他狀態就會取消。
              </p>
            )}
            <h3 className="mt-6 text-sm font-semibold text-ink/70">故事全文（{s.storyContent.length.toLocaleString()} 字）</h3>
            {/* 純文字顯示（React 會自動跳脫，不會執行投稿裡的 HTML／程式碼） */}
            <p className="mt-2 whitespace-pre-line rounded-xl bg-cream/70 p-4 text-[15px] leading-relaxed text-ink">{s.storyContent}</p>
          </section>

          <section className="rounded-2xl border border-line bg-white p-6">
            <h3 className="text-sm font-semibold text-ink">授權紀錄</h3>
            <dl className="mt-3 grid gap-2 text-sm">
              <div className="flex gap-3">
                <dt className="w-24 shrink-0 text-ink/50">是否同意</dt>
                <dd className="font-medium text-green-700">{s.consentAccepted ? "✓ 已勾選同意" : "未同意"}</dd>
              </div>
              <div className="flex gap-3">
                <dt className="w-24 shrink-0 text-ink/50">同意時間</dt>
                <dd className="tabular-nums">{dateTime(s.consentAcceptedAt)}</dd>
              </div>
              <div className="flex gap-3">
                <dt className="w-24 shrink-0 text-ink/50">授權版本</dt>
                <dd className="font-mono text-xs">{s.consentVersion}</dd>
              </div>
              <div className="flex gap-3">
                <dt className="w-24 shrink-0 text-ink/50">授權全文</dt>
                <dd className="text-xs leading-relaxed text-ink/70">{s.consentText}</dd>
              </div>
            </dl>
          </section>
        </div>

        <section className="h-fit rounded-2xl border border-line bg-white p-6 lg:sticky lg:top-28">
          <h3 className="mb-4 text-sm font-semibold text-ink">管理</h3>
          <StoryManageForm
            initial={{
              id,
              status: s.status ?? "pending",
              adminNotes: s.adminNotes ?? "",
              episodeNumber: s.episodeNumber ?? "",
              youtubeUrl: s.youtubeUrl ?? "",
              isPublic: Boolean(s.isPublic),
              publicContent: s.publicContent ?? "",
              storyContent: s.storyContent,
            }}
          />
          {s.youtubeUrl && (
            <a href={s.youtubeUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-sm font-medium text-brand-navy hover:underline">
              ▶ 開啟 YouTube 影片
            </a>
          )}
          {s.updatedBy && <p className="mt-3 text-xs text-ink/40">最後由 {s.updatedBy} 修改</p>}
        </section>
      </div>
    </>
  );
}
