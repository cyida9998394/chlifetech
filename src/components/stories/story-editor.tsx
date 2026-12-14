"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  IndustryChips,
  StoryCounter,
  storyFieldClass,
} from "@/components/stories/story-form";
import CleanupBar from "@/components/stories/cleanup-bar";
import {
  STORY_HINT,
  STORY_ONE_RULE,
  STORY_RULES,
  STORY_MAX_LENGTH,
  STORY_MIN_LENGTH,
} from "@/lib/workplace-story-options";

type Story = {
  storyNo: number;
  industry: string;
  industryOther: string;
  storyContent: string;
  statusLabel: string;
  editable: boolean;
  createdAt: string;
  editedAt: string | null;
};

type State =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; story: Story }
  | { kind: "withdrawn" };

async function call(token: string, payload: Record<string, unknown>) {
  const res = await fetch("/api/stories/manage", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, ...payload }),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

const when = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("zh-TW", {
        timeZone: "Asia/Taipei",
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "";

// 投稿者修改自己的投稿：密鑰放在網址 # 後面（不會傳到伺服器記錄裡），由這裡讀出來再送給 API
export default function StoryEditor() {
  const [token, setToken] = useState("");
  const [state, setState] = useState<State>({ kind: "loading" });
  const [industry, setIndustry] = useState("");
  const [industryOther, setIndustryOther] = useState("");
  const [story, setStory] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  useEffect(() => {
    const t = window.location.hash.slice(1);
    let cancelled = false;
    (async () => {
      if (!t) {
        if (!cancelled)
          setState({
            kind: "error",
            message: "找不到修改連結。請使用投稿成功時拿到的完整連結。",
          });
        return;
      }
      const { ok, data } = await call(t, { action: "get" });
      if (cancelled) return;
      if (!ok)
        return setState({
          kind: "error",
          message: data.error ?? "讀取失敗，請稍後再試。",
        });
      setToken(t);
      setIndustry(data.story.industry);
      setIndustryOther(data.story.industryOther ?? "");
      setStory(data.story.storyContent);
      setState({ kind: "ready", story: data.story });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setNotice(null);
    const { ok, data } = await call(token, {
      action: "update",
      industry,
      industryOther,
      storyContent: story,
    });
    setBusy(false);
    if (!ok)
      return setNotice({
        ok: false,
        text: data.error ?? "儲存失敗，請稍後再試。",
      });
    setState({ kind: "ready", story: data.story });
    setNotice({ ok: true, text: "已儲存修改！" });
  }

  async function withdraw() {
    if (!window.confirm("確定要撤回這篇投稿嗎？撤回後會直接刪除，無法復原。"))
      return;
    setBusy(true);
    const { ok, data } = await call(token, { action: "withdraw" });
    setBusy(false);
    if (!ok)
      return setNotice({
        ok: false,
        text: data.error ?? "撤回失敗，請稍後再試。",
      });
    setState({ kind: "withdrawn" });
  }

  if (state.kind === "loading")
    return <p className="py-10 text-center text-white/50">讀取中…</p>;
  if (state.kind === "error" || state.kind === "withdrawn") {
    return (
      <div className="flex flex-col items-center py-6 text-center">
        <p className="text-4xl" aria-hidden>
          {state.kind === "withdrawn" ? "👋" : "👻"}
        </p>
        <p className="mt-4 text-white/80">
          {state.kind === "withdrawn" ? "投稿已撤回並刪除。" : state.message}
        </p>
        <Link
          href="/stories"
          className="m-press mt-6 rounded-full bg-yellow-400 px-6 py-3 text-sm font-bold text-black hover:bg-yellow-300"
        >
          回到投稿頁
        </Link>
      </div>
    );
  }

  const s = state.story;
  const length = story.trim().length;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3 text-sm text-white/60">
        <span className="font-mono font-semibold text-yellow-300">
          投稿 #{String(s.storyNo).padStart(4, "0")}
        </span>
        <span className="rounded-full border border-white/20 px-2.5 py-0.5 text-xs">
          {s.statusLabel}
        </span>
        <span className="text-xs">投稿於 {when(s.createdAt)}</span>
        {s.editedAt && (
          <span className="text-xs">・最後修改 {when(s.editedAt)}</span>
        )}
      </div>

      {!s.editable ? (
        <>
          <p className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-white/70">
            這篇投稿已經進入「{s.statusLabel}
            」，內容已鎖定，不能再修改或撤回。謝謝你的分享！
          </p>
          <p className="whitespace-pre-line rounded-2xl border border-white/10 bg-black/30 p-4 text-[15px] leading-relaxed text-white/80">
            {s.storyContent}
          </p>
        </>
      ) : (
        <form onSubmit={save} className="flex flex-col gap-6">
          <fieldset>
            <legend className="mb-3 text-sm font-semibold text-white">
              職業／產業{" "}
              <span className="font-normal text-white/45">（選填）</span>
            </legend>
            <IndustryChips
              value={industry}
              onChange={setIndustry}
              other={industryOther}
              onOtherChange={setIndustryOther}
            />
          </fieldset>
          <label className="flex flex-col gap-3">
            <span className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-white">
                職場鬼故事
              </span>
              <span className="text-xs leading-relaxed font-normal text-white/50">
                {STORY_HINT}
              </span>
              <span className="flex items-start gap-1.5 text-xs leading-relaxed font-medium text-yellow-200/90">
                <span aria-hidden>📝</span>
                {STORY_ONE_RULE}
              </span>
              <span className="flex items-start gap-1.5 text-xs leading-relaxed font-medium text-red-300">
                <span aria-hidden>🚫</span>
                {STORY_RULES}
              </span>
            </span>
            <textarea
              value={story}
              onChange={(e) => setStory(e.target.value)}
              rows={10}
              maxLength={STORY_MAX_LENGTH + 200}
              className={`${storyFieldClass} min-h-60 resize-y`}
            />
            <div className="flex flex-wrap items-start justify-between gap-2">
              <CleanupBar text={story} onApply={setStory} />
              <StoryCounter length={length} />
            </div>
          </label>
          {notice && (
            <p
              role={notice.ok ? "status" : "alert"}
              className={`rounded-xl px-4 py-2.5 text-sm ${notice.ok ? "bg-green-500/10 text-green-300" : "bg-red-500/10 text-red-300"}`}
            >
              {notice.text}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={
                busy || length < STORY_MIN_LENGTH || length > STORY_MAX_LENGTH
              }
              className="m-press m-lift rounded-full bg-yellow-400 px-6 py-3 text-sm font-black text-black hover:bg-yellow-300 disabled:opacity-50"
            >
              {busy ? "處理中…" : "儲存修改"}
            </button>
            <button
              type="button"
              onClick={withdraw}
              disabled={busy}
              className="m-press rounded-full border border-red-500/50 px-5 py-3 text-sm font-medium text-red-300 hover:bg-red-500/10 disabled:opacity-50"
            >
              撤回投稿
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
