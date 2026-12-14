"use client";

import { useState } from "react";
import { cleanupStory, hasProfanity } from "@/lib/story-cleanup";

// 故事欄位下方：「✨ 幫我整理文字」（遮髒話、藏個資、整理標點，不用 AI、不連外部服務）
// 偵測到不雅用語時先提醒；送出時伺服器也會自動遮蔽
export default function CleanupBar({
  text,
  onApply,
  tone = "dark",
}: {
  text: string;
  onApply: (next: string) => void;
  tone?: "dark" | "light";
}) {
  // 整理結果只在文字沒再被改動時顯示
  const [result, setResult] = useState<{ for: string; text: string } | null>(null);
  const report = result && result.for === text ? result.text : "";
  const dirty = hasProfanity(text);
  const dark = tone === "dark";

  function run() {
    const r = cleanupStory(text);
    const parts = [
      r.profanity > 0 && `遮蔽 ${r.profanity} 個不雅用語`,
      r.personal > 0 && `隱藏 ${r.personal} 筆個人資料`,
      r.tidy > 0 && `整理 ${r.tidy} 處標點與空白`,
    ].filter(Boolean);
    onApply(r.text);
    setResult({ for: r.text, text: parts.length ? `✓ 已${parts.join("、")}` : "✓ 看起來很乾淨，不需要整理" });
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <button
        type="button"
        onClick={run}
        disabled={!text.trim()}
        className={`m-press inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-40 ${
          dark ? "border-yellow-400/50 text-yellow-300 hover:bg-yellow-400/10" : "border-brand-navy/40 text-brand-navy hover:bg-brand-soft"
        }`}
      >
        ✨ 幫我整理文字
      </button>
      {report ? (
        <span role="status" className={`text-xs ${dark ? "text-green-300" : "text-green-700"}`}>
          {report}
        </span>
      ) : dirty ? (
        <span className={`text-xs ${dark ? "text-yellow-300" : "text-amber-700"}`}>⚠️ 偵測到不雅用語，送出時會自動以＊＊遮蔽</span>
      ) : (
        <span className={`text-xs ${dark ? "text-white/40" : "text-ink/45"}`}>自動遮蔽髒話、隱藏電話／Email、整理標點</span>
      )}
    </div>
  );
}
