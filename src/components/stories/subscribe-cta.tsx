import { YOUTUBE_CHANNEL_URL } from "@/lib/workplace-story-options";

function YoutubeMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 20" className={className} aria-hidden>
      <rect width="28" height="20" rx="5" fill="#ff0033" />
      <path d="M11 5.5v9l8-4.5-8-4.5Z" fill="#fff" />
    </svg>
  );
}

// 請大家訂閱 CH 斜槓研究所：card = 投稿頁首屏的卡片；compact = 投稿成功畫面裡的小區塊
export default function SubscribeCta({ variant = "card" }: { variant?: "card" | "compact" }) {
  const button = (
    <a
      href={YOUTUBE_CHANNEL_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="m-press m-lift m-shine inline-flex shrink-0 items-center gap-2 rounded-full bg-[#ff0033] px-5 py-2.5 text-sm font-black text-white hover:bg-[#e6002e]"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
        <path d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z" />
      </svg>
      訂閱頻道
    </a>
  );

  if (variant === "compact") {
    return (
      <div className="mt-7 flex w-full flex-col items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-center sm:flex-row sm:text-left">
        <YoutubeMark className="h-7 w-10 shrink-0" />
        <p className="flex-1 text-sm leading-relaxed text-white/75">
          想看你的故事變成短劇？請多多支持、<b className="text-white">訂閱 CH 斜槓研究所</b>，開啟小鈴鐺 🔔 新片上架第一時間通知你！
        </p>
        {button}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur sm:flex-row sm:items-center">
      <YoutubeMark className="h-8 w-11 shrink-0" />
      <div className="flex-1">
        <p className="font-bold text-white">喜歡我們的職場短劇嗎？</p>
        <p className="mt-0.5 text-sm leading-relaxed text-white/65">請多多支持、訂閱 CH 斜槓研究所，開啟小鈴鐺 🔔 下一集職場鬼故事不錯過！</p>
      </div>
      {button}
    </div>
  );
}
