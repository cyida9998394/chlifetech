import Image from "next/image";

export default function Logo({ variant = "dark" }: { variant?: "dark" | "light" }) {
  const isLight = variant === "light";
  return (
    // 手機上稍微縮小；文字固定一行，太窄的手機（< 360px）只顯示圖示，避免被右邊按鈕擠到換行
    <div className="flex items-center gap-2 sm:gap-2.5">
      <Image
        src="/ch-logo.png"
        alt="CH Life Tech"
        width={462}
        height={277}
        className="h-8 w-auto sm:h-9"
        style={{ width: "auto" }}
        priority
      />
      <div className="whitespace-nowrap leading-tight max-[359px]:hidden">
        <p
          className={`text-[13px] font-bold tracking-wide sm:text-sm ${
            isLight ? "text-white" : "text-ink"
          }`}
        >
          CH LIFE TECH
        </p>
        <p
          className={`w-full text-justify text-[10px] font-medium sm:text-[11px] [text-align-last:justify] [text-justify:inter-character] ${
            isLight ? "text-white/60" : "text-ink/50"
          }`}
        >
          承禾生活科技
        </p>
      </div>
    </div>
  );
}
