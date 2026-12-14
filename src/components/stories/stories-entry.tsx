"use client";

import Link from "next/link";
import { useRef } from "react";
import InView from "@/components/motion/in-view";
import Ghost from "@/components/stories/ghost";
import Typewriter from "@/components/stories/typewriter";

const QUOTES = [
  "主管：「這個很簡單，明天上線。」",
  "同事：「這不是我的工作喔。」",
  "老闆：「我們公司就像一個大家庭。」",
  "客戶：「感覺不對，但說不出哪裡不對。」",
];

// 首頁的「職場鬼故事」入口（滿版）：幽靈漂浮、打字機輪播職場名言、滑鼠移入時黃色微光跟著滑鼠
export default function StoriesEntry() {
  const ref = useRef<HTMLElement>(null);

  function onMove(e: React.MouseEvent<HTMLElement>) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--sx", `${e.clientX - r.left}px`);
    el.style.setProperty("--sy", `${e.clientY - r.top}px`);
  }

  return (
    <section ref={ref} onMouseMove={onMove} className="st-entry relative isolate overflow-hidden bg-[#0d0d10] text-white">
      <InView className="absolute inset-0 -z-10">
        {/* 背景：格線、光暈 */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="st-grid" />
          <div className="m-glow top-[-30%] left-[-5%] h-96 w-96 bg-yellow-400/15" />
          <div className="m-glow right-[-5%] bottom-[-40%] h-96 w-96 bg-red-500/15" style={{ animationDelay: "-4s" }} />
        </div>
      </InView>
      {/* 滑鼠微光 */}
      <span aria-hidden className="st-entry-spot" />

      <InView className="m-in relative mx-auto grid max-w-7xl items-center gap-8 px-6 py-20 md:grid-cols-[1fr_auto] lg:px-10 lg:py-24">
        <div>
          {/* 手機：小幽靈漂在右上角 */}
          <Ghost className="st-ghost absolute top-12 right-6 w-16 opacity-90 md:hidden" />
          <p className="flex flex-wrap items-center gap-3 pr-20 text-xs font-semibold tracking-[0.3em] text-yellow-300 md:pr-0">
            CH 斜槓研究所
            <span className="rounded-md border-2 border-red-500 px-2 py-0.5 text-[11px] font-black tracking-[0.15em] text-red-400">
              匿名投稿
            </span>
          </p>
          <h2 className="mt-4 text-3xl font-black sm:text-5xl">
            👻{" "}
            <span className="bg-[linear-gradient(transparent_62%,rgba(250,204,21,0.85)_62%,rgba(250,204,21,0.85)_92%,transparent_92%)] px-1">
              職場鬼故事
            </span>
          </h2>

          {/* 打字機：輪播職場名言 */}
          <div className="mt-6 max-w-xl rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 font-mono text-[15px] text-white/85 sm:text-base">
            <Typewriter lines={QUOTES} />
          </div>

          <p className="mt-6 text-lg leading-snug font-bold sm:text-2xl">
            你的職場創傷，可能是下一集的
            <span className="whitespace-nowrap">
              <span className="text-red-400">快樂來源</span>。🤣
            </span>
          </p>
          <p className="mt-2 text-sm text-white/55">不用登入、不留姓名，匿名分享你的職場經歷。</p>

          <Link
            href="/stories"
            className="m-press m-lift m-shine group mt-8 inline-flex items-center gap-2 rounded-full bg-yellow-400 px-6 py-3 text-sm font-black text-black hover:bg-yellow-300"
          >
            我要匿名投稿
            <span aria-hidden className="transition-transform duration-500 group-hover:translate-x-1">
              →
            </span>
          </Link>
        </div>

        <div className="relative mx-auto hidden w-52 md:block lg:w-64">
          <div aria-hidden className="m-glow inset-[10%] bg-white/10" />
          <Ghost className="st-ghost relative w-full drop-shadow-[0_20px_40px_rgba(250,204,21,0.15)]" />
        </div>
      </InView>
    </section>
  );
}
