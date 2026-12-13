"use client";

import { useState } from "react";
import { ArrowRightIcon } from "@/components/icons";

type Status = "idle" | "loading" | "success" | "error";

// 電子報訂閱：輸入框聚焦柔光、按鈕點擊回饋；成功時打勾動畫，失敗時輕輕搖晃（依實際訂閱結果）
export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  // 每次失敗加一，讓搖晃動畫重播
  const [errorKey, setErrorKey] = useState(0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMessage(data.error ?? "訂閱失敗，請稍後再試。");
        setErrorKey((k) => k + 1);
        return;
      }
      setStatus("success");
      setMessage(data.message ?? "訂閱成功！");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("網路異常，請稍後再試。");
      setErrorKey((k) => k + 1);
    }
  }

  if (status === "success") {
    return (
      <p className="flex items-center gap-2.5 text-sm font-medium text-white" role="status">
        <span className="m-pop flex h-7 w-7 items-center justify-center rounded-full bg-white/20">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" className="m-check h-4 w-4" aria-hidden>
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
        </span>
        {message}
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-sm flex-col gap-2 sm:items-end">
      <div key={errorKey} className={`flex w-full items-center gap-2 ${errorKey > 0 && status === "error" ? "m-shake" : ""}`}>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="輸入您的 Email"
          aria-invalid={status === "error"}
          className="m-field w-full rounded-full border border-white/30 bg-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/50 focus:border-white/80 focus:bg-white/15"
        />
        <button
          type="submit"
          disabled={status === "loading"}
          className="m-press m-shine group inline-flex shrink-0 items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white hover:text-ink disabled:opacity-60"
        >
          {status === "loading" ? "傳送中" : "訂閱"}
          <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
      {status === "error" && (
        <p className="m-pop text-xs text-red-300" role="alert">
          {message}
        </p>
      )}
    </form>
  );
}
