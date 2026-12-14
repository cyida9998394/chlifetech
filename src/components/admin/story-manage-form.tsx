"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useState } from "react";
import { saveStory, type StoryActionResult } from "@/app/admin/stories/actions";
import CleanupBar from "@/components/stories/cleanup-bar";
import { EPISODE_MAX_LENGTH, NOTE_MAX_LENGTH, REJECTED_RETENTION_DAYS, STORY_MAX_LENGTH, STORY_STATUSES } from "@/lib/workplace-story-options";

const inputClass = "rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink outline-none transition-colors focus:border-brand";
const labelClass = "flex flex-col gap-1.5 text-sm font-medium text-ink/80";
const hintClass = "text-xs font-normal text-ink/45";

export type StoryManageValues = {
  id: string;
  status: string;
  adminNotes: string;
  episodeNumber: string;
  youtubeUrl: string;
  isPublic: boolean;
  publicContent: string;
  storyContent: string;
};

// 後台：修改投稿狀態、前台公開設定、備註、集數、YouTube 連結
export default function StoryManageForm({ initial }: { initial: StoryManageValues }) {
  const router = useRouter();
  const [state, action, pending] = useActionState<StoryActionResult | null, FormData>(saveStory, null);
  const [status, setStatus] = useState(initial.status);
  const [isPublic, setIsPublic] = useState(initial.isPublic);
  const [publicContent, setPublicContent] = useState(initial.publicContent);

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  function togglePublic(on: boolean) {
    setIsPublic(on);
    // 第一次勾選時，先帶入原文，方便刪掉可識別的細節
    if (on && !publicContent) setPublicContent(initial.storyContent);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      className="flex flex-col gap-5"
    >
      <input type="hidden" name="id" value={initial.id} />

      <label className={labelClass}>
        投稿狀態
        <select
          name="status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            if (e.target.value === "rejected") setIsPublic(false);
          }}
          className={inputClass}
        >
          {STORY_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        {status === "rejected" && initial.status !== "rejected" && (
          <span className="text-xs font-normal text-red-600">改成「不採用」後，這篇投稿會在 {REJECTED_RETENTION_DAYS} 天後自動刪除，也不能公開展示。</span>
        )}
      </label>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className={labelClass}>
          影片集數 <span className={hintClass}>例如「工程師不務正業 EP.3」</span>
          <input name="episodeNumber" defaultValue={initial.episodeNumber} maxLength={EPISODE_MAX_LENGTH} className={inputClass} />
        </label>
        <label className={labelClass}>
          YouTube 影片連結
          <input name="youtubeUrl" type="url" defaultValue={initial.youtubeUrl} placeholder="https://youtu.be/…" className={inputClass} />
        </label>
      </div>

      <label className={labelClass}>
        管理員備註 <span className={hintClass}>只有後台看得到，最多 {NOTE_MAX_LENGTH} 字</span>
        <textarea name="adminNotes" defaultValue={initial.adminNotes} rows={3} maxLength={NOTE_MAX_LENGTH} className={inputClass} />
      </label>

      <div className={`rounded-2xl border-2 p-5 transition-colors ${isPublic ? "border-green-600 bg-green-50" : "border-line bg-cream/60"}`}>
        <label className={`flex items-start gap-3 ${status === "rejected" ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}>
          <input
            type="checkbox"
            name="isPublic"
            checked={isPublic}
            disabled={status === "rejected"}
            onChange={(e) => togglePublic(e.target.checked)}
            className="mt-0.5 h-6 w-6 shrink-0 accent-green-600"
          />
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            {/* 標題和「公開中」放同一行，手機上說明文字才有完整寬度 */}
            <span className="flex flex-wrap items-center gap-2">
              {/* 螢光筆標註 */}
              <span className="w-fit bg-[linear-gradient(transparent_50%,#fde047_50%,#fde047_92%,transparent_92%)] px-1 text-lg font-black text-ink">公開展示</span>
              {isPublic && <span className="shrink-0 rounded-full bg-green-600 px-2.5 py-0.5 text-xs font-bold text-white">公開中</span>}
            </span>
            <span className="text-sm text-ink/60">勾選後，這篇會出現在前台投稿頁的「大家的職場鬼故事」</span>
          </span>
        </label>
        <p className="mt-3 text-sm leading-relaxed text-ink/55">
          公開的是下面的「公開版內容」，不是原文。請先刪掉公司名稱、人名、地點等可識別的細節。投稿者修改投稿後會自動取消公開，需要重新審核。
        </p>
        {isPublic && (
          <label className="mt-4 flex flex-col gap-1.5 text-base font-bold text-ink">
            公開版內容
            <textarea
              name="publicContent"
              value={publicContent}
              onChange={(e) => setPublicContent(e.target.value)}
              rows={8}
              maxLength={STORY_MAX_LENGTH}
              className={`${inputClass} font-normal`}
            />
            <span className="font-normal">
              <CleanupBar text={publicContent} onApply={setPublicContent} tone="light" />
            </span>
          </label>
        )}
        {!isPublic && <input type="hidden" name="publicContent" value={publicContent} />}
      </div>

      <div className="flex items-center gap-3">
        <button disabled={pending} className="rounded-full bg-brand-navy px-6 py-2.5 text-sm font-medium text-white hover:bg-brand-navy/85 disabled:opacity-60">
          {pending ? "儲存中…" : "儲存"}
        </button>
        {state && <p className={`text-sm ${state.ok ? "text-green-700" : "text-red-600"}`}>{state.message}</p>}
      </div>
    </form>
  );
}
