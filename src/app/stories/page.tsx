import type { Metadata } from "next";
import { connection } from "next/server";
import InView from "@/components/motion/in-view";
import Ghost, { Paper } from "@/components/stories/ghost";
import StoryForm from "@/components/stories/story-form";
import PublicStoryCard from "@/components/stories/public-story-card";
import SubscribeCta from "@/components/stories/subscribe-cta";
import { getPublicStories, issueFormTicket } from "@/lib/workplace-stories";
import { industryLabel, storyNoLabel } from "@/lib/workplace-story-options";
import { taipeiDate } from "@/lib/order-report";

const TITLE = "👻 職場鬼故事匿名投稿｜CH 斜槓研究所";
const DESC = "你的職場創傷，可能是下一集的快樂來源。遇過荒謬主管、奇葩同事，或讓你懷疑人生的公司制度嗎？不用登入、不留姓名，匿名分享你的職場鬼故事！";

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  alternates: { canonical: "/stories" },
  openGraph: { title: TITLE, description: DESC, url: "/stories", type: "website" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESC },
};

// 飄在背景的文件
const PAPERS = [
  { left: "6%", top: "18%", w: 34, dur: "13s", delay: "0s", r: "-10deg", px: "8px" },
  { left: "88%", top: "14%", w: 28, dur: "16s", delay: "-4s", r: "12deg", px: "-10px" },
  { left: "80%", top: "68%", w: 38, dur: "15s", delay: "-7s", r: "-6deg", px: "12px" },
  { left: "12%", top: "74%", w: 26, dur: "12s", delay: "-2s", r: "8deg", px: "-8px" },
];

// 職場鬼故事匿名投稿頁：不需要登入；每次開啟都產生新的表單票券（防機器人），所以是即時頁面
export default async function StoriesPage() {
  await connection();
  const [ticket, stories] = [issueFormTicket(), await getPublicStories()];

  return (
    <div className="st-page relative overflow-hidden">
      {/* ── 首屏 ── */}
      <InView as="section" className="relative isolate overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="st-grid" />
          <div className="m-glow top-[-20%] left-[-10%] h-[420px] w-[420px] bg-yellow-400/15" />
          <div className="m-glow right-[-8%] bottom-[-30%] h-[420px] w-[420px] bg-red-500/15" style={{ animationDelay: "-4s" }} />
          {PAPERS.map((p, i) => (
            <span
              key={i}
              className="st-paper"
              style={{ left: p.left, top: p.top, width: p.w, "--dur": p.dur, "--delay": p.delay, "--r": p.r, "--px": p.px } as React.CSSProperties}
            >
              <Paper className="w-full opacity-70" />
            </span>
          ))}
        </div>

        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-6 pt-16 pb-14 md:grid-cols-[1.4fr_1fr] md:pt-24 md:pb-20 lg:px-10">
          <InView className="m-lines">
            <p className="m-line flex items-center gap-3 text-xs font-semibold tracking-[0.35em] text-yellow-300" style={{ "--i": 0 } as React.CSSProperties}>
              CH 斜槓研究所
              <span className="st-stamp inline-block rounded-md px-2 py-0.5 text-[11px] font-black tracking-[0.2em]">匿名投稿</span>
            </p>
            <h1 className="m-line mt-5 text-5xl leading-[1.1] font-black sm:text-7xl" style={{ "--i": 1 } as React.CSSProperties}>
              <span className="st-marker px-1 text-white">職場鬼故事</span>
            </h1>
            <p className="m-line mt-3 text-lg font-bold text-white/70 sm:text-xl" style={{ "--i": 2 } as React.CSSProperties}>
              👻 職場鬼故事匿名投稿
            </p>
            <p className="m-line mt-7 text-2xl leading-snug font-black text-white sm:text-3xl" style={{ "--i": 3 } as React.CSSProperties}>
              你的職場創傷，
              <br />
              可能是下一集的<span className="text-red-400">快樂來源</span>。🤣
            </p>
            <p className="m-line mt-5 max-w-xl leading-relaxed text-white/65" style={{ "--i": 4 } as React.CSSProperties}>
              遇過荒謬主管、奇葩同事，或讓你懷疑人生的公司制度嗎？歡迎匿名分享你的職場鬼故事！
            </p>
            <div className="m-line mt-8 flex flex-wrap gap-3" style={{ "--i": 5 } as React.CSSProperties}>
              <a href="#submit" className="m-press m-lift m-shine rounded-full bg-yellow-400 px-6 py-3 text-sm font-black text-black hover:bg-yellow-300">
                我要投稿 ↓
              </a>
              {stories.length > 0 && (
                <a href="#wall" className="m-press rounded-full border border-white/25 px-6 py-3 text-sm font-medium text-white hover:border-white/60">
                  看看大家的故事
                </a>
              )}
            </div>
            <ul className="m-line mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/50" style={{ "--i": 6 } as React.CSSProperties}>
              <li>✓ 不用登入</li>
              <li>✓ 不留姓名、Email</li>
              <li>✓ 審核前可修改或撤回</li>
            </ul>
            <div className="m-line mt-8 max-w-xl" style={{ "--i": 7 } as React.CSSProperties}>
              <SubscribeCta />
            </div>
          </InView>

          <div className="relative mx-auto w-36 sm:w-56 md:w-full md:max-w-[280px]">
            <div aria-hidden className="m-glow inset-[10%] bg-white/10" />
            <Ghost className="st-ghost relative w-full drop-shadow-[0_20px_40px_rgba(250,204,21,0.15)]" />
          </div>
        </div>
      </InView>

      {/* ── 投稿表單 ── */}
      <section id="submit" className="relative scroll-mt-24 px-4 pb-20 sm:px-6 lg:px-10">
        <InView className="m-in mx-auto max-w-3xl">
          <div className="relative rounded-3xl border border-white/10 bg-zinc-900/80 p-6 shadow-2xl shadow-black/40 backdrop-blur sm:p-10">
            <div className="mb-8 flex items-center gap-3">
              <span className="h-6 w-1.5 rounded-full bg-red-500" />
              <h2 className="text-xl font-black text-white sm:text-2xl">寫下你的職場鬼故事</h2>
            </div>
            <StoryForm ticket={ticket} />
          </div>
        </InView>
      </section>

      {/* ── 公開的投稿（管理員審核、匿名化後才會出現） ── */}
      {stories.length > 0 && (
        <InView as="section" id="wall" className="relative scroll-mt-24 border-t border-white/10 px-6 py-20 lg:px-10">
          <div className="mx-auto max-w-6xl">
            <InView className="m-in mb-10 text-center">
              <p className="text-xs font-semibold tracking-[0.35em] text-yellow-300">STORY WALL</p>
              <h2 className="mt-3 text-3xl font-black text-white">大家的職場鬼故事</h2>
              <p className="mt-3 text-sm text-white/55">經過審核和匿名化處理後公開，看看你是不是也遇過。</p>
            </InView>
            <div className="m-stagger-children grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {stories.map((s) => (
                <PublicStoryCard
                  key={s.id}
                  no={storyNoLabel(s.storyNo)}
                  industry={industryLabel(s.industry, s.industryOther)}
                  date={taipeiDate(s.date)}
                  content={s.content}
                  youtubeUrl={s.youtubeUrl}
                  episode={s.episode}
                />
              ))}
            </div>
          </div>
        </InView>
      )}
    </div>
  );
}
