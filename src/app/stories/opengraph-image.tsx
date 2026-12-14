import { ImageResponse } from "next/og";

// 分享到社群時的預覽圖（1200×630）：深色背景、黃色標題、幽靈
export const alt = "職場鬼故事匿名投稿｜CH 斜槓研究所";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const LINES = ["CH 斜槓研究所", "匿名投稿", "職場鬼故事", "你的職場創傷，", "可能是下一集的快樂來源。", "不用登入・不留姓名", "chlifetech.com.tw/stories"];

// 只下載圖片上用到的字（Noto Sans TC，Google Fonts，開放授權）
async function loadFont(weight: number) {
  const text = encodeURIComponent(Array.from(new Set(LINES.join(""))).join(""));
  const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@${weight}&text=${text}`)).text();
  const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
  if (!url) throw new Error("無法載入字型");
  return (await fetch(url)).arrayBuffer();
}

export default async function Image() {
  const [black, bold] = await Promise.all([loadFont(900), loadFont(700)]);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "radial-gradient(circle at 15% 10%, rgba(250,204,21,0.22), transparent 45%), radial-gradient(circle at 90% 95%, rgba(239,68,68,0.22), transparent 45%), #0d0d10",
          color: "#fafafa",
          fontFamily: "Noto Sans TC",
          padding: "64px 72px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 30, color: "#fde047", fontWeight: 700, letterSpacing: 6 }}>
            CH 斜槓研究所
            <div style={{ display: "flex", border: "3px solid #ef4444", color: "#ef4444", borderRadius: 10, padding: "2px 14px", fontSize: 26, transform: "rotate(-6deg)" }}>
              匿名投稿
            </div>
          </div>
          <div style={{ display: "flex", marginTop: 26, fontSize: 132, fontWeight: 900, lineHeight: 1.05 }}>
            <div style={{ display: "flex", background: "linear-gradient(transparent 62%, #facc15 62%, #facc15 92%, transparent 92%)", padding: "0 8px", color: "#fff" }}>
              職場鬼故事
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 34, fontSize: 46, fontWeight: 900, lineHeight: 1.35 }}>
            <span>你的職場創傷，</span>
            <span style={{ display: "flex" }}>
              可能是下一集的<span style={{ color: "#f87171" }}>快樂來源</span>。
            </span>
          </div>
          <div style={{ display: "flex", marginTop: "auto", gap: 28, fontSize: 26, color: "rgba(255,255,255,0.6)", fontWeight: 700 }}>
            <span>不用登入・不留姓名</span>
            <span style={{ color: "#fde047" }}>chlifetech.com.tw/stories</span>
          </div>
        </div>
        <svg width="300" height="350" viewBox="0 0 120 140" style={{ marginTop: 70 }}>
          <path
            d="M60 8C33 8 16 28 16 56v62c0 4 4 6 7 3l9-8 9 9c2 2 5 2 7 0l12-11 12 11c2 2 5 2 7 0l9-9 9 8c3 3 7 1 7-3V56C104 28 87 8 60 8Z"
            fill="#f4f4f5"
          />
          <ellipse cx="45" cy="56" rx="7" ry="9" fill="#18181b" />
          <ellipse cx="75" cy="56" rx="7" ry="9" fill="#18181b" />
          <ellipse cx="60" cy="80" rx="8" ry="6" fill="#18181b" />
          <ellipse cx="36" cy="70" rx="6" ry="3.5" fill="#f87171" opacity="0.6" />
          <ellipse cx="84" cy="70" rx="6" ry="3.5" fill="#f87171" opacity="0.6" />
          <path d="M52 88l8 10 8-10" fill="none" stroke="#facc15" strokeWidth="2" />
          <rect x="49" y="96" width="22" height="16" rx="2" fill="#facc15" />
        </svg>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Noto Sans TC", data: black, weight: 900, style: "normal" },
        { name: "Noto Sans TC", data: bold, weight: 700, style: "normal" },
      ],
    },
  );
}
