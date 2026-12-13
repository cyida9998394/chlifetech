// 首屏機器人主視覺：自己畫的 SVG（沒有用到外部圖片，沒有授權問題）
export default function Robot({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 460" className={className} role="img" aria-label="承禾未來科技研究室的機器人主視覺">
      <defs>
        <linearGradient id="ft-shell" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4f8fc" />
          <stop offset="0.55" stopColor="#c9d8ea" />
          <stop offset="1" stopColor="#7f9bbd" />
        </linearGradient>
        <linearGradient id="ft-visor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d2547" />
          <stop offset="1" stopColor="#04101f" />
        </linearGradient>
        <radialGradient id="ft-eye">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.35" stopColor="#8fd3ff" />
          <stop offset="1" stopColor="#3a78ad" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ft-core">
          <stop offset="0" stopColor="#e9f7ff" />
          <stop offset="0.4" stopColor="#8fd3ff" />
          <stop offset="1" stopColor="#3a78ad" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ft-edge" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8fd3ff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#8fd3ff" />
          <stop offset="1" stopColor="#8fd3ff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* 天線 */}
      <line x1="200" y1="58" x2="200" y2="22" stroke="#9fb6d1" strokeWidth="4" strokeLinecap="round" />
      <circle cx="200" cy="18" r="8" fill="url(#ft-eye)" />
      <circle cx="200" cy="18" r="3.5" fill="#e9f7ff" />

      {/* 頭 */}
      <rect x="110" y="56" width="180" height="140" rx="56" fill="url(#ft-shell)" />
      <rect x="128" y="86" width="144" height="80" rx="40" fill="url(#ft-visor)" />
      <rect x="140" y="92" width="120" height="6" rx="3" fill="#ffffff" opacity="0.12" />
      {/* 眼睛 */}
      <circle cx="172" cy="126" r="22" fill="url(#ft-eye)" opacity="0.9" />
      <circle cx="228" cy="126" r="22" fill="url(#ft-eye)" opacity="0.9" />
      <rect x="163" y="122" width="18" height="8" rx="4" fill="#e9f7ff" />
      <rect x="219" y="122" width="18" height="8" rx="4" fill="#e9f7ff" />
      {/* 耳朵 */}
      <rect x="96" y="104" width="20" height="44" rx="10" fill="#9fb6d1" />
      <rect x="284" y="104" width="20" height="44" rx="10" fill="#9fb6d1" />

      {/* 脖子 */}
      <rect x="180" y="194" width="40" height="20" rx="6" fill="#6f8bab" />

      {/* 肩膀和手臂 */}
      <rect x="66" y="226" width="64" height="150" rx="32" fill="url(#ft-shell)" />
      <rect x="270" y="226" width="64" height="150" rx="32" fill="url(#ft-shell)" />
      <circle cx="98" cy="388" r="22" fill="#9fb6d1" />
      <circle cx="302" cy="388" r="22" fill="#9fb6d1" />

      {/* 身體 */}
      <rect x="120" y="212" width="160" height="196" rx="48" fill="url(#ft-shell)" />
      <rect x="144" y="246" width="112" height="112" rx="28" fill="url(#ft-visor)" />
      {/* 胸口能量核心 */}
      <circle cx="200" cy="302" r="40" fill="url(#ft-core)" opacity="0.85" />
      <circle cx="200" cy="302" r="24" fill="none" stroke="#8fd3ff" strokeWidth="2" opacity="0.8" />
      <circle cx="200" cy="302" r="10" fill="#e9f7ff" />
      <path d="M160 384 H240" stroke="url(#ft-edge)" strokeWidth="2" />
      {/* CH 標記 */}
      <text x="200" y="236" textAnchor="middle" fontSize="13" fontWeight="700" letterSpacing="3" fill="#3a78ad" opacity="0.75">
        CH LAB
      </text>
    </svg>
  );
}
