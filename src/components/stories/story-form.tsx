"use client";

import Link from "next/link";
import SubscribeCta from "@/components/stories/subscribe-cta";
import CleanupBar from "@/components/stories/cleanup-bar";
import { useRef, useState } from "react";
import {
  CONSENT_TEXT,
  INDUSTRY_OTHER_MAX_LENGTH,
  PRIVACY_NOTICE,
  STORY_HINT,
  STORY_ONE_RULE,
  STORY_RULES,
  STORY_INDUSTRIES,
  STORY_MAX_LENGTH,
  STORY_MIN_LENGTH,
} from "@/lib/workplace-story-options";

export const storyFieldClass =
  "st-field w-full rounded-2xl border border-white/15 bg-black/40 px-4 py-3 text-[15px] leading-relaxed text-white placeholder:text-white/35";

// 職業／產業選項晶片（選填，可以再點一次取消）；選「其他」時下面出現填寫欄位
export function IndustryChips({
  value,
  onChange,
  other,
  onOtherChange,
}: {
  value: string;
  onChange: (v: string) => void;
  other: string;
  onOtherChange: (v: string) => void;
}) {
  return (
    <>
      <div
        className="flex flex-wrap gap-2"
        role="radiogroup"
        aria-label="職業／產業"
      >
        {STORY_INDUSTRIES.map((i) => {
          const on = value === i.value;
          return (
            <button
              key={i.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(on ? "" : i.value)}
              className={`st-chip rounded-full border px-3.5 py-1.5 text-sm ${
                on
                  ? "border-yellow-400 bg-yellow-400 font-semibold text-black"
                  : "border-white/20 text-white/75 hover:border-white/50"
              }`}
            >
              {i.label}
            </button>
          );
        })}
      </div>
      {value === "other" && (
        <input
          value={other}
          onChange={(e) => onOtherChange(e.target.value)}
          maxLength={INDUSTRY_OTHER_MAX_LENGTH}
          placeholder="例如：設計師、教育業、醫療業"
          aria-label="請填寫你的職業／產業"
          autoFocus
          className={`${storyFieldClass} m-pop mt-3 py-2.5 sm:max-w-md`}
        />
      )}
    </>
  );
}

export function StoryCounter({ length }: { length: number }) {
  const tooShort = length > 0 && length < STORY_MIN_LENGTH;
  const tooLong = length > STORY_MAX_LENGTH;
  return (
    <p
      className={`ml-auto text-right text-xs tabular-nums ${tooLong ? "text-red-400" : tooShort ? "text-yellow-300" : "text-white/40"}`}
    >
      {tooShort ? `至少 ${STORY_MIN_LENGTH} 字・` : ""}
      {length.toLocaleString()} / {STORY_MAX_LENGTH.toLocaleString()}
    </p>
  );
}

// 授權文字：「公開展示」放大並用螢光筆標註，讓投稿者清楚知道故事可能公開
const HIGHLIGHT = "公開展示";
function ConsentText() {
  const i = CONSENT_TEXT.lastIndexOf(HIGHLIGHT);
  if (i < 0) return <>{CONSENT_TEXT}</>;
  return (
    <>
      {CONSENT_TEXT.slice(0, i)}
      <mark className="mx-0.5 rounded-sm bg-yellow-300 px-1.5 py-0.5 text-[1.1em] font-black text-black">
        {HIGHLIGHT}
      </mark>
      {CONSENT_TEXT.slice(i + HIGHLIGHT.length)}
    </>
  );
}

type Done = { storyNo: number; editUrl: string };

// 匿名投稿表單：送出中鎖定按鈕防重複投稿；成功後顯示投稿成功和專屬修改連結
export default function StoryForm({ ticket }: { ticket: string }) {
  const [industry, setIndustry] = useState("");
  const [industryOther, setIndustryOther] = useState("");
  const [story, setStory] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [errorKey, setErrorKey] = useState(0);
  const [done, setDone] = useState<Done | null>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  const sending = useRef(false);

  const length = story.trim().length;
  const ready =
    length >= STORY_MIN_LENGTH && length <= STORY_MAX_LENGTH && consent;

  function fail(message: string) {
    setError(message);
    setErrorKey((k) => k + 1);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (sending.current) return;
    if (length < STORY_MIN_LENGTH)
      return fail(`故事至少要 ${STORY_MIN_LENGTH} 個字，多說一點細節吧！`);
    if (length > STORY_MAX_LENGTH)
      return fail(`故事最多 ${STORY_MAX_LENGTH} 個字。`);
    if (!consent) return fail("請勾選匿名改編授權後再送出。");
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          industry,
          industryOther,
          storyContent: story,
          consent,
          ticket,
          website: honeypot.current?.value ?? "",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return fail(data.error ?? "送出失敗，請稍後再試。");
      setDone({
        storyNo: data.storyNo,
        editUrl: data.editToken
          ? `${window.location.origin}/stories/edit#${data.editToken}`
          : "",
      });
      window.scrollTo({
        top: document.getElementById("submit")?.offsetTop ?? 0,
        behavior: "smooth",
      });
    } catch {
      fail("網路異常，請稍後再試。");
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  function again() {
    setStory("");
    setIndustry("");
    setIndustryOther("");
    setConsent(false);
    setDone(null);
  }

  if (done) return <StorySuccess done={done} onAgain={again} />;

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-7">
      {/* 機器人陷阱：一般人看不到、不會填 */}
      <div
        aria-hidden
        className="absolute -left-[9999px] h-px w-px overflow-hidden"
      >
        <label>
          網站
          <input
            ref={honeypot}
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
          />
        </label>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-sm font-semibold text-white">
          職業／產業 <span className="font-normal text-white/45">（選填）</span>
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
            職場鬼故事 <span className="text-red-400">*</span>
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
          rows={9}
          maxLength={STORY_MAX_LENGTH + 200}
          required
          placeholder="事情是怎麼發生的？主管或同事說了什麼？最荒謬的地方是什麼？"
          className={`${storyFieldClass} min-h-56 resize-y`}
        />
        <div className="flex flex-wrap items-start justify-between gap-2">
          <CleanupBar text={story} onApply={setStory} />
          <StoryCounter length={length} />
        </div>
      </label>

      <label className="flex cursor-pointer items-start gap-3.5 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-5 text-sm leading-[2.1] tracking-wide text-white/80 transition-colors hover:border-yellow-400/40">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          required
          className="mt-2 h-4 w-4 shrink-0 accent-yellow-400"
        />
        <span>
          <span className="text-red-400">* </span>
          <ConsentText />
        </span>
      </label>

      <p className="text-xs leading-relaxed text-white/45">
        🔒 {PRIVACY_NOTICE}
      </p>

      <div key={errorKey} className={error ? "m-shake" : ""}>
        {error && (
          <p
            role="alert"
            className="mb-3 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-sm text-red-300"
          >
            {error}
          </p>
        )}
        <div className="flex flex-col items-center gap-3 pt-2">
          <div className="relative w-full sm:w-auto">
            <button
              type="submit"
              disabled={busy}
              aria-disabled={!ready}
              className={`m-press m-shine m-lift inline-flex w-full items-center justify-center gap-2 rounded-full px-8 py-4 text-base font-black transition-colors sm:w-auto ${
                ready
                  ? "bg-yellow-400 text-black hover:bg-yellow-300"
                  : "bg-white/15 text-white/60"
              } disabled:opacity-60`}
            >
              {busy ? "送出中…" : "👻 點我匿名送出鬼故事"}
            </button>
            {/* 可愛的手寫小標註，輕輕晃動 */}
            <span
              aria-hidden
              className="st-nudge font-kurewa mt-1.5 flex items-center justify-center gap-1 text-lg whitespace-nowrap text-yellow-300 sm:absolute sm:top-1/2 sm:left-full sm:ml-4 sm:-mt-[1.05em] sm:origin-left"
            >
              <span className="hidden sm:inline">←</span>
              <span className="sm:hidden">↑</span>
              請勇敢點下去
              <span className="text-base">💪</span>
            </span>
          </div>
        </div>
      </div>
    </form>
  );
}

function StorySuccess({ done, onAgain }: { done: Done; onAgain: () => void }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(done.editUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* 複製失敗就讓使用者自己選取 */
    }
  }
  return (
    <div
      className="m-stagger-children flex flex-col items-center text-center"
      role="status"
    >
      <span className="m-pop text-6xl" aria-hidden>
        🎉
      </span>
      <h3 className="mt-4 text-2xl font-black text-white sm:text-3xl">
        投稿成功！
      </h3>
      <p className="mt-3 font-semibold text-yellow-300">
        你的職場鬼故事已經成功送出！
      </p>
      <p className="mt-3 max-w-md leading-relaxed text-white/70">
        感謝你的分享，我們會仔細閱讀每一篇故事。說不定下一集的職場鬼故事，就是你的經歷！🤣
      </p>

      {done.editUrl && (
        <div className="mt-7 w-full rounded-2xl border border-yellow-400/30 bg-yellow-400/[0.06] p-4 text-left">
          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-yellow-300">
            ✏️ 你的專屬修改連結
            <span className="rounded-full bg-yellow-400/15 px-2 py-0.5 text-[11px] font-medium text-yellow-200">
              只會顯示這一次
            </span>
          </p>
          <p className="mt-1 text-xs leading-relaxed text-white/55">
            審核前可以用這個連結修改或撤回投稿。連結就是你的鑰匙，我們不會記錄你是誰，所以弄丟就無法找回，也請不要分享給別人。
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              readOnly
              value={done.editUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2 font-mono text-xs text-white/80"
            />
            <button
              type="button"
              onClick={copy}
              className="m-press shrink-0 rounded-xl bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/20"
            >
              {copied ? "已複製 ✓" : "複製連結"}
            </button>
          </div>
        </div>
      )}

      <SubscribeCta variant="compact" />

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="m-press m-lift rounded-full border border-white/25 px-6 py-3 text-sm font-medium text-white hover:border-white/60"
        >
          返回官網首頁
        </Link>
        <button
          type="button"
          onClick={onAgain}
          className="m-press m-lift rounded-full bg-yellow-400 px-6 py-3 text-sm font-bold text-black hover:bg-yellow-300"
        >
          再投稿一篇
        </button>
      </div>
    </div>
  );
}
