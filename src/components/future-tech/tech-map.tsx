"use client";

import { useState } from "react";

// 科技探索地圖：AI 在中間，連到其他科技領域；滑鼠移到節點上，相關的連線和節點會亮起來
type Node = { id: string; label: string; en: string; x: number; y: number; category?: string };

const NODES: Node[] = [
  { id: "ai", label: "人工智慧", en: "AI", x: 300, y: 200, category: "ai" },
  { id: "robotics", label: "機器人科技", en: "Robotics", x: 120, y: 90, category: "robotics" },
  { id: "mobility", label: "智慧移動", en: "Smart Mobility", x: 480, y: 90, category: "mobility" },
  { id: "living", label: "智慧生活", en: "Smart Living", x: 500, y: 320, category: "living" },
  { id: "sensing", label: "感測與物聯網", en: "Sensing & IoT", x: 100, y: 310 },
  { id: "chips", label: "晶片與運算", en: "Chips & Compute", x: 300, y: 370 },
  { id: "energy", label: "電池與能源", en: "Energy", x: 300, y: 40 },
];

// 哪些領域彼此相關
const LINKS: [string, string][] = [
  ["ai", "robotics"],
  ["ai", "mobility"],
  ["ai", "living"],
  ["ai", "sensing"],
  ["ai", "chips"],
  ["robotics", "sensing"],
  ["robotics", "energy"],
  ["mobility", "energy"],
  ["mobility", "sensing"],
  ["living", "sensing"],
  ["living", "chips"],
  ["chips", "sensing"],
];

export default function TechMap() {
  const [active, setActive] = useState<string | null>(null);
  const related = (id: string) => !active || id === active || LINKS.some(([a, b]) => (a === active && b === id) || (b === active && a === id));
  const nodeOf = (id: string) => NODES.find((n) => n.id === id)!;

  return (
    <div className="ft-glass relative overflow-hidden rounded-3xl p-4 sm:p-8">
      <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 overflow-hidden rounded-full opacity-60">
        <div className="ft-radar h-full w-full rounded-full" />
      </div>
      <svg viewBox="0 0 600 410" className="relative w-full" role="img" aria-label="科技領域關聯圖">
        {LINKS.map(([a, b]) => {
          const on = active ? a === active || b === active : false;
          const na = nodeOf(a);
          const nb = nodeOf(b);
          return (
            <line
              key={a + b}
              x1={na.x}
              y1={na.y}
              x2={nb.x}
              y2={nb.y}
              className={on ? "ft-flow-line" : ""}
              stroke={on ? "#8fd3ff" : "rgba(143,211,255,0.22)"}
              strokeWidth={on ? 2 : 1}
              style={{ transition: "stroke 0.4s ease" }}
            />
          );
        })}
        {NODES.map((n) => {
          const isCenter = n.id === "ai";
          const on = related(n.id);
          const content = (
            <g
              onMouseEnter={() => setActive(n.id)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(n.id)}
              onBlur={() => setActive(null)}
              style={{ opacity: on ? 1 : 0.3, transition: "opacity 0.4s ease", cursor: n.category ? "pointer" : "default" }}
            >
              <circle cx={n.x} cy={n.y} r={isCenter ? 46 : 34} fill="rgba(11,29,56,0.85)" stroke={active === n.id ? "#8fd3ff" : "rgba(143,211,255,0.45)"} strokeWidth="1.5" />
              {isCenter && <circle cx={n.x} cy={n.y} r={58} fill="none" stroke="rgba(143,211,255,0.25)" strokeDasharray="4 8" className="ft-flow-line" />}
              <text x={n.x} y={n.y - 2} textAnchor="middle" fontSize={isCenter ? 15 : 12.5} fontWeight="700" fill="#ffffff">
                {n.label}
              </text>
              <text x={n.x} y={n.y + 14} textAnchor="middle" fontSize="9" letterSpacing="1" fill="#8fd3ff">
                {n.en}
              </text>
            </g>
          );
          // 有文章分類的節點可以點，跳到下面的文章區並篩選那個分類
          return n.category ? (
            <a key={n.id} href={`?cat=${n.category}#articles`} aria-label={`看「${n.label}」相關文章`}>
              {content}
            </a>
          ) : (
            <g key={n.id} tabIndex={0}>
              {content}
            </g>
          );
        })}
      </svg>
      <p className="relative mt-2 text-center text-xs text-white/50">滑鼠移到節點上看彼此的關聯，點有分類的領域可以看相關文章</p>
    </div>
  );
}
