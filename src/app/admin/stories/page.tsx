import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { countPurgingSoon, findStories, readStoryQuery } from "@/lib/workplace-stories";
import { REJECTED_RETENTION_DAYS, STORY_INDUSTRIES, STORY_STATUSES, industryLabel, storyNoLabel } from "@/lib/workplace-story-options";
import { WorkplaceStoryModel } from "@/models/workplace-story";
import { taipeiDate } from "@/lib/order-report";
import { EmptyRow, PageTitle, Table, Td } from "@/components/admin/ui";
import StoryStatusBadge from "@/components/admin/story-status-badge";
import DeleteStoryButton from "@/components/admin/delete-story-button";

const fieldClass = "rounded-full border border-line bg-white px-4 py-2 text-sm outline-none focus:border-ink";

const dateTime = (d?: Date | null) =>
  d ? d.toLocaleString("zh-TW", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }) : "";

// 後台：職場鬼故事投稿管理（列表、搜尋、篩選、保存期限）
export default async function AdminStoriesPage({ searchParams }: PageProps<"/admin/stories">) {
  await requireAdminPage();
  const query = readStoryQuery(await searchParams);
  await connectDB();
  const [stories, counts, publicCount, purgeSoon] = await Promise.all([
    findStories(query),
    WorkplaceStoryModel.aggregate<{ _id: string; n: number }>([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    WorkplaceStoryModel.countDocuments({ isPublic: true }),
    countPurgingSoon(30),
  ]);
  const countOf = (s: string) => counts.find((c) => c._id === s)?.n ?? 0;
  const total = counts.reduce((sum, c) => sum + c.n, 0);
  const filtering = Boolean(query.q || query.industry || query.status || query.from || query.to);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageTitle title="職場鬼故事投稿管理" desc="CH 斜槓研究所的匿名投稿。投稿內容只有管理員看得到，勾選「公開展示」的才會出現在前台。" />
        <a
          href="/stories"
          target="_blank"
          rel="noreferrer"
          className="rounded-full border border-brand-navy px-4 py-2 text-sm font-medium text-brand-navy transition-colors hover:bg-brand-navy hover:text-white"
        >
          查看投稿頁 ↗
        </a>
      </div>

      {/* 各狀態數量（點了就篩選） */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {[
          { label: "全部", value: total, href: "/admin/stories", active: !query.status },
          ...STORY_STATUSES.map((s) => ({ label: s.label, value: countOf(s.value), href: `/admin/stories?status=${s.value}`, active: query.status === s.value })),
          { label: "前台公開中", value: publicCount, href: "/admin/stories?status=public", active: query.status === "public" },
        ].map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className={`rounded-2xl border bg-white px-4 py-3 transition-colors hover:border-ink/40 ${s.active ? "border-brand-navy ring-1 ring-brand-navy" : "border-line"}`}
          >
            <p className="text-xs text-ink/50">{s.label}</p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-ink">{s.value}</p>
          </Link>
        ))}
      </div>

      {/* 資料保存說明 */}
      <div className="mb-5 rounded-2xl border border-line bg-white px-5 py-3 text-xs leading-relaxed text-ink/60">
        🗂️ 資料保存：標成「不採用」的投稿會在 <b className="text-ink">{REJECTED_RETENTION_DAYS} 天後自動刪除</b>（改回其他狀態就會取消），其他狀態會一直保留到手動刪除。
        {purgeSoon > 0 && <span className="ml-1 font-medium text-red-600">有 {purgeSoon} 篇將在 30 天內自動刪除。</span>}
        投稿不記錄姓名、Email 或 IP。
      </div>

      {/* 查詢 */}
      <form className="mb-5 flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-white p-4">
        <label className="flex flex-col gap-1 text-xs text-ink/60">
          搜尋
          <input name="q" defaultValue={query.q} placeholder="故事內容、職業、備註、集數、編號" className={`${fieldClass} w-56`} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-ink/60">
          職業／產業
          <select name="industry" defaultValue={query.industry} className={fieldClass}>
            <option value="">全部</option>
            {STORY_INDUSTRIES.map((i) => (
              <option key={i.value} value={i.value}>
                {i.label}
              </option>
            ))}
            <option value="none">未填寫</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-ink/60">
          狀態
          <select name="status" defaultValue={query.status} className={fieldClass}>
            <option value="">全部</option>
            {STORY_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
            <option value="public">前台公開中</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-ink/60">
          投稿日期（起）
          <input name="from" type="date" defaultValue={query.from} className={fieldClass} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-ink/60">
          投稿日期（迄）
          <input name="to" type="date" defaultValue={query.to} className={fieldClass} />
        </label>
        <button className="rounded-full bg-ink px-5 py-2 text-sm font-medium text-white hover:bg-ink/85">查詢</button>
        {filtering && (
          <Link href="/admin/stories" className="self-center pb-2 text-sm text-ink/50 underline underline-offset-4">
            清除
          </Link>
        )}
      </form>

      <Table head={["投稿編號", "投稿時間", "職業／產業", "故事摘要", "狀態", "操作"]}>
        {stories.length === 0 && <EmptyRow colSpan={6} text={filtering ? "找不到符合的投稿" : "還沒有投稿"} />}
        {stories.map((s) => {
          const id = s._id.toString();
          const no = storyNoLabel(s.storyNo);
          return (
            <tr key={id}>
              <Td className="font-mono font-medium">
                <Link href={`/admin/stories/${id}`} className="hover:underline">
                  {no}
                </Link>
              </Td>
              <Td className="text-xs whitespace-nowrap tabular-nums">{dateTime(s.createdAt)}</Td>
              <Td className="text-xs whitespace-nowrap">{industryLabel(s.industry, s.industryOther)}</Td>
              <Td align="left">
                <Link href={`/admin/stories/${id}`} className="line-clamp-2 max-w-md text-ink/80 hover:text-ink">
                  {s.storyContent}
                </Link>
                {(s.episodeNumber || s.editedAt) && (
                  <p className="mt-1 text-[11px] text-ink/45">
                    {s.episodeNumber && `🎬 ${s.episodeNumber}`}
                    {s.episodeNumber && s.editedAt && "・"}
                    {s.editedAt && "投稿者修改過"}
                  </p>
                )}
              </Td>
              <Td>
                <div className="flex flex-col items-center gap-1">
                  <StoryStatusBadge status={s.status} />
                  {s.isPublic && <span className="text-[11px] font-medium text-green-700">● 前台公開</span>}
                  {s.purgeAt && <span className="text-[11px] text-red-600">{taipeiDate(s.purgeAt)} 自動刪除</span>}
                </div>
              </Td>
              <Td>
                <div className="flex items-center justify-center gap-4">
                  <Link href={`/admin/stories/${id}`} className="text-sm font-medium text-ink whitespace-nowrap hover:underline">
                    查看
                  </Link>
                  <DeleteStoryButton id={id} no={no} />
                </div>
              </Td>
            </tr>
          );
        })}
      </Table>
      {stories.length >= 500 && <p className="mt-3 text-xs text-ink/50">最多列出 500 筆，請用日期或關鍵字縮小範圍。</p>}
    </>
  );
}
