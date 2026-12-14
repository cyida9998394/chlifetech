"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useState } from "react";
import { saveStory, type StoryActionResult } from "@/app/admin/stories/actions";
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

      <div className="rounded-2xl border border-line bg-cream/60 p-4">
        <label className="flex items-center gap-2.5 text-sm font-semibold text-ink">
          <input
            type="checkbox"
            name="isPublic"
            checked={isPublic}
            disabled={status === "rejected"}
            onChange={(e) => togglePublic(e.target.checked)}
            className="h-4 w-4 accent-brand-navy"
          />
          在前台 /stories 公開展示
        </label>
        <p className="mt-1 text-xs text-ink/50">
          公開的是下面的「公開版內容」，不是原文。請先刪掉公司名稱、人名、地點等可識別的細節。投稿者修改投稿後會自動取消公開，需要重新審核。
        </p>
        {isPublic && (
          <label className={`${labelClass} mt-3`}>
            公開版內容
            <textarea
              name="publicContent"
              value={publicContent}
              onChange={(e) => setPublicContent(e.target.value)}
              rows={8}
              maxLength={STORY_MAX_LENGTH}
              className={inputClass}
            />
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
