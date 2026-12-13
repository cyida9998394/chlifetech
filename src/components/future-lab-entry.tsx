import Link from "next/link";
import InView from "@/components/motion/in-view";
import Particles from "@/components/future-tech/particles";

// 科技連線的節點（百分比位置）和連線，畫在背景右半邊
const NODES: [number, number][] = [
  [58, 22], [72, 14], [86, 30], [66, 46], [80, 58], [92, 70], [62, 76], [74, 86],
];
const LINKS: [number, number][] = [
  [0, 1], [1, 2], [0, 3], [3, 4], [2, 4], [4, 5], [3, 6], [6, 7], [4, 7], [1, 3],
];

// 首頁的「未來科技研究室」入口：深海軍藍、科技網格、粒子、會發光的科技連線
// 離開畫面時，裡面的持續動畫會暫停（InView 的 data-inview）
export default function FutureLabEntry() {
  return (
    <InView as="section" className="ft-page relative isolate overflow-hidden">
      <div aria-hidden className="absolute inset-0">
        <div className="ft-grid" />
        <div className="ft-glow top-[-30%] left-[-10%] h-[420px] w-[520px] bg-[#3a78ad]/35" />
        <div className="ft-glow right-[-10%] bottom-[-40%] h-[420px] w-[520px] bg-[#8fd3ff]/20" style={{ animationDelay: "-3s" }} />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full opacity-70">
          {LINKS.map(([a, b]) => (
            <line
              key={`${a}-${b}`}
              x1={NODES[a][0]}
              y1={NODES[a][1]}
              x2={NODES[b][0]}
              y2={NODES[b][1]}
              className="ft-flow-line"
              stroke="#8fd3ff"
              strokeOpacity="0.35"
              strokeWidth="0.15"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        {NODES.map(([x, y], i) => (
          <span
            key={i}
            className="ft-glow absolute h-2 w-2 !rounded-full bg-[#8fd3ff]"
            style={{ left: `${x}%`, top: `${y}%`, filter: "none", boxShadow: "0 0 14px 4px rgba(143,211,255,0.55)", animationDelay: `${-i * 0.8}s` }}
          />
        ))}
      </div>
      <Particles count={20} seed={21} />

      <div className="relative mx-auto max-w-7xl px-6 py-24 lg:px-10 lg:py-28">
        <InView className="m-lines max-w-xl">
          <span className="m-line block text-xs font-semibold tracking-[0.4em] text-[#8fd3ff]" style={{ "--i": 0 } as React.CSSProperties}>
            CH FUTURE TECH LAB
          </span>
          <span className="m-line block mt-5 text-3xl leading-tight font-black text-white sm:text-5xl" style={{ "--i": 1 } as React.CSSProperties}>
            未來，不只一種可能。
          </span>
          <span className="m-line block w-fit ft-gradient-text mt-4 text-lg font-bold sm:text-xl" style={{ "--i": 2 } as React.CSSProperties}>
            人工智慧 × 機器人 × 智慧生活
          </span>
          <span className="m-line block mt-9" style={{ "--i": 3 } as React.CSSProperties}>
            <Link
              href="/future-tech"
              className="ft-border-flow m-lift m-press inline-flex items-center gap-2 rounded-full bg-[#8fd3ff] px-6 py-3 text-sm font-bold text-[#071427]"
            >
              探索未來科技 <span aria-hidden>→</span>
            </Link>
          </span>
        </InView>
      </div>
    </InView>
  );
}
