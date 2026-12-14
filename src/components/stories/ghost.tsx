import { useId } from "react";

// 幽靈插圖（簡單 SVG，眼睛會眨）；漸層用 useId 取唯一名稱，同一頁放好幾隻也不會互相影響
export default function Ghost({ className = "" }: { className?: string }) {
  const gid = `st-ghost-body-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 120 140" className={className} aria-hidden>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fafafa" />
          <stop offset="1" stopColor="#d4d4d8" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="134" rx="34" ry="5" fill="#000" opacity="0.35" />
      <path
        d="M60 8C33 8 16 28 16 56v62c0 4 4 6 7 3l9-8 9 9c2 2 5 2 7 0l12-11 12 11c2 2 5 2 7 0l9-9 9 8c3 3 7 1 7-3V56C104 28 87 8 60 8Z"
        fill={`url(#${gid})`}
      />
      <g className="st-blink">
        <ellipse cx="45" cy="56" rx="7" ry="9" fill="#18181b" />
        <ellipse cx="75" cy="56" rx="7" ry="9" fill="#18181b" />
      </g>
      <ellipse cx="60" cy="80" rx="8" ry="6" fill="#18181b" />
      <ellipse cx="36" cy="70" rx="6" ry="3.5" fill="#f87171" opacity="0.5" />
      <ellipse cx="84" cy="70" rx="6" ry="3.5" fill="#f87171" opacity="0.5" />
      {/* 掛在身上的識別證 */}
      <path d="M52 88l8 10 8-10" fill="none" stroke="#facc15" strokeWidth="2" />
      <rect x="49" y="96" width="22" height="16" rx="2" fill="#facc15" />
      <rect x="53" y="101" width="14" height="2" rx="1" fill="#18181b" opacity="0.6" />
      <rect x="53" y="105" width="9" height="2" rx="1" fill="#18181b" opacity="0.4" />
    </svg>
  );
}

// 一張文件（飄落裝飾用）
export function Paper({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 50" className={className} aria-hidden>
      <path d="M4 2h22l10 10v34a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" fill="#27272a" stroke="#52525b" />
      <path d="M26 2v10h10" fill="none" stroke="#52525b" />
      <path d="M8 20h22M8 26h22M8 32h16" stroke="#71717a" strokeWidth="2" strokeLinecap="round" />
      <circle cx="29" cy="39" r="5" fill="none" stroke="#ef4444" strokeWidth="1.5" />
    </svg>
  );
}
