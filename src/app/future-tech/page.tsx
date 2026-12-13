import type { Metadata } from "next";
import Link from "next/link";
import InView from "@/components/motion/in-view";
import Particles from "@/components/future-tech/particles";
import MouseParallax from "@/components/motion/mouse-parallax";
import Robot from "@/components/future-tech/robot";
import TechMap from "@/components/future-tech/tech-map";
import TiltCard from "@/components/future-tech/tilt-card";
import Timeline, { type TimelineItem } from "@/components/future-tech/timeline";
import ArticleList from "@/components/future-tech/article-list";
import { getArticleCategories, getPublishedArticles } from "@/lib/articles";

export const metadata: Metadata = {
  title: "承禾未來科技研究室｜CH Future Tech Lab",
  description: "探索未來，讓科技走進生活。承禾生活科技的未來科技研究室：機器人、人工智慧、智慧移動與智慧生活的知識與觀點。",
  alternates: { canonical: "/future-tech" },
};

const TITLE = "承禾未來科技研究室";

// 機器人專題：介紹常見的機器人類型（一般知識，不是承禾的產品或研發成果）
const ROBOT_TOPICS = [
  { en: "Humanoid", title: "人形機器人", text: "模仿人體結構的雙足機器人，目標是在原本為人設計的環境裡工作，例如搬運與巡檢。", tags: ["雙足行走", "全身控制"] },
  { en: "Cobot", title: "協作機器人", text: "能和人在同一個工作空間安全合作的機械手臂，常見於組裝、包裝與檢測。", tags: ["力感測", "安全停止"] },
  { en: "Service", title: "服務型機器人", text: "出現在餐廳、展館與大樓裡，負責送餐、導覽、清潔等日常服務。", tags: ["室內導航", "人機互動"] },
  { en: "AMR", title: "自主移動機器人", text: "靠感測器和地圖自己規劃路線、閃避障礙，廣泛用在倉儲與物流。", tags: ["SLAM", "路徑規劃"] },
  { en: "Vision", title: "機器視覺", text: "讓機器「看懂」影像：辨識物體、判斷位置，也能找出產品瑕疵。", tags: ["影像辨識", "深度相機"] },
  { en: "Dexterity", title: "靈巧手與觸覺", text: "多指機械手搭配觸覺感測，讓機器人能拿取不同形狀、軟硬的物品。", tags: ["觸覺感測", "抓取規劃"] },
];

// 科技發展時間軸（公開的歷史事件）
const TIMELINE: TimelineItem[] = [
  { year: "1961", title: "第一台工業機器人上線", text: "Unimate 機械手臂進入汽車工廠產線，開啟工業自動化的時代。" },
  { year: "1997", title: "電腦在西洋棋擊敗世界冠軍", text: "IBM 的「深藍」擊敗棋王卡斯帕洛夫，成為人工智慧發展的重要里程碑。" },
  { year: "2000", title: "人形機器人走上舞台", text: "Honda 發表雙足人形機器人 ASIMO，展示機器人行走與互動的可能。" },
  { year: "2004", title: "火星探測車登陸", text: "NASA 的精神號與機會號在火星表面自主行駛、進行探勘。" },
  { year: "2012", title: "深度學習突破", text: "AlexNet 在 ImageNet 影像辨識競賽大幅領先，帶動深度學習快速發展。" },
  { year: "2016", title: "AI 在圍棋擊敗頂尖棋士", text: "AlphaGo 擊敗李世乭，展現機器學習在複雜決策上的能力。" },
  { year: "2017", title: "Transformer 架構發表", text: "注意力機制成為之後大型語言模型的基礎架構。" },
  { year: "2022", title: "生成式 AI 走進大眾", text: "對話式 AI 服務普及，人們開始在日常工作與生活中使用 AI。" },
  { year: "NOW", title: "AI 與機器人走進日常", text: "AI 進入更多日常裝置，人形與服務型機器人也開始在工廠、倉儲等場域試點應用。" },
];

// 承禾關注的方向（是我們正在關注與探索的，不是已完成的研發成果）
const FOCUS = [
  { title: "智慧生活小物", text: "把顯示、感應等科技放進日常配件，像是 NFC 電子墨水屏鑰匙圈，讓科技自然地陪在身邊。" },
  { title: "AI 走進日常", text: "持續關注 AI 如何讓生活更便利，也思考它在居家、出行與工作上的合適角色。" },
  { title: "個人化體驗", text: "從配色客製開始，讓每個人都能擁有屬於自己風格的科技產品。" },
];

export default async function FutureTechPage({ searchParams }: PageProps<"/future-tech">) {
  const params = await searchParams;
  const initialCategory = typeof params.cat === "string" ? params.cat : "";
  const [articles, categories] = await Promise.all([getPublishedArticles(), getArticleCategories()]);

  return (
    <div className="ft-page overflow-hidden">
      {/* ── 1. 沉浸式首屏 ── */}
      <MouseParallax className="relative isolate">
        <InView as="section" className="relative min-h-[min(calc(100vh-5rem),880px)] overflow-hidden">
          <div aria-hidden className="absolute inset-0 overflow-hidden">
            <div className="ft-grid" />
            <div className="ft-glow top-[-10%] left-[-10%] h-[420px] w-[420px] bg-[#3a78ad]/40" />
            <div className="ft-glow right-[-8%] bottom-[-10%] h-[380px] w-[380px] bg-[#8fd3ff]/25" style={{ animationDelay: "-3s" }} />
          </div>
          <Particles count={36} />

          <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-6 py-20 lg:grid-cols-[1.1fr_1fr] lg:px-10 lg:py-28">
            <div style={{ transform: "translate3d(calc(var(--mx) * -8px), calc(var(--my) * -6px), 0)", transition: "transform 0.4s ease-out" }}>
              <p className="ft-rise text-xs font-semibold tracking-[0.4em] text-[#8fd3ff]" style={{ "--delay": "0.1s" } as React.CSSProperties}>
                CH FUTURE TECH LAB
              </p>
              <h1 className="mt-5 text-4xl font-black leading-tight text-white sm:text-6xl" aria-label={TITLE}>
                {Array.from(TITLE).map((ch, i) => (
                  <span key={i} aria-hidden className="ft-rise inline-block" style={{ "--delay": `${0.25 + i * 0.06}s` } as React.CSSProperties}>
                    {ch}
                  </span>
                ))}
              </h1>
              <p className="ft-rise ft-gradient-text mt-5 text-xl font-bold sm:text-2xl" style={{ "--delay": "0.95s" } as React.CSSProperties}>
                探索未來，讓科技走進生活。
              </p>
              <p className="ft-rise mt-5 max-w-lg leading-relaxed text-white/65" style={{ "--delay": "1.1s" } as React.CSSProperties}>
                從機器人、人工智慧到智慧移動與智慧生活，我們整理科技的發展脈絡，也分享承禾對未來生活的想像。
              </p>
              <div className="ft-rise mt-9 flex flex-wrap gap-4" style={{ "--delay": "1.25s" } as React.CSSProperties}>
                <a href="#map" className="ft-border-flow m-lift m-press rounded-full bg-[#8fd3ff] px-6 py-3 text-sm font-bold text-[#071427]">
                  開始探索 ↓
                </a>
                <a href="#articles" className="m-press rounded-full border border-white/25 px-6 py-3 text-sm font-medium text-white transition-colors hover:border-[#8fd3ff] hover:text-[#8fd3ff]">
                  閱讀科技文章
                </a>
              </div>
            </div>

            {/* 機器人主視覺：背後光環和雷達，滑鼠移動時有視差 */}
            <div className="relative mx-auto w-full max-w-md">
              {/* 圓形光環：雷達掃描＋掃描光線都只在圓裡面 */}
              <div aria-hidden className="absolute inset-[8%] overflow-hidden rounded-full border border-[#8fd3ff]/20">
                <div className="ft-radar h-full w-full rounded-full opacity-70" />
                <div className="ft-scan" />
              </div>
              <div aria-hidden className="ft-glow inset-[18%] bg-[#8fd3ff]/30" />
              <div
                className="relative"
                style={{ transform: "translate3d(calc(var(--mx) * 14px), calc(var(--my) * 10px), 0)", transition: "transform 0.4s ease-out" }}
              >
                <div className="ft-hover-float relative">
                  <Robot className="relative w-full drop-shadow-[0_30px_60px_rgba(143,211,255,0.25)]" />
                </div>
              </div>
            </div>
          </div>
        </InView>
      </MouseParallax>

      {/* ── 2. 科技探索地圖 ── */}
      <InView as="section" id="map" className="relative scroll-mt-24 px-6 py-24 lg:px-10">
        <div className="mx-auto max-w-5xl">
          <InView className="m-in">
            <SectionTitle en="TECH MAP" title="科技探索地圖" text="各種科技不是各自發展，而是彼此串連。人工智慧是核心，連結機器人、移動、生活與底層的感測和運算。" />
          </InView>
          <InView delay={150} className="m-in">
            <TechMap />
          </InView>
        </div>
      </InView>

      {/* ── 3. 機器人專題 ── */}
      <InView as="section" className="relative px-6 py-24 lg:px-10">
        <div className="mx-auto max-w-6xl">
          <InView className="m-in">
            <SectionTitle en="ROBOTICS" title="機器人專題探索" text="機器人有很多種樣子。滑鼠移到卡片上，看看它們各自擅長什麼。" />
          </InView>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {ROBOT_TOPICS.map((t, i) => (
              <InView key={t.title} delay={i * 80} className="m-in">
                <TiltCard className="ft-glass h-full rounded-2xl p-6">
                  <p className="text-[11px] font-semibold tracking-[0.3em] text-[#8fd3ff]">{t.en.toUpperCase()}</p>
                  <h3 className="mt-2 text-xl font-bold text-white">{t.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/65">{t.text}</p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {t.tags.map((tag) => (
                      <span key={tag} className="rounded-full border border-[#8fd3ff]/30 px-2.5 py-0.5 text-xs text-[#8fd3ff]">
                        {tag}
                      </span>
                    ))}
                  </div>
                </TiltCard>
              </InView>
            ))}
          </div>
        </div>
      </InView>

      {/* ── 4. 科技發展時間軸 ── */}
      <InView as="section" className="relative px-6 py-24 lg:px-10">
        <InView className="m-in">
          <SectionTitle en="TIMELINE" title="科技發展時間軸" text="往下捲動，看看機器人與人工智慧走過的重要時刻。" />
        </InView>
        <Timeline items={TIMELINE} />
      </InView>

      {/* ── 5. 科技知識文章 ── */}
      <InView as="section" id="articles" className="relative scroll-mt-24 px-6 py-24 lg:px-10">
        <div className="mx-auto max-w-6xl">
          <InView className="m-in">
            <SectionTitle en="ARTICLES" title="科技知識文章" text="研究室整理的科技知識與觀點，依分類瀏覽或直接搜尋。" />
          </InView>
          <ArticleList articles={articles} categories={categories} initialCategory={initialCategory} />
        </div>
      </InView>

      {/* ── 6. 承禾的未來探索 ── */}
      <InView as="section" className="relative px-6 pt-24 pb-32 lg:px-10">
        <div aria-hidden className="ft-glow top-10 left-1/2 h-[300px] w-[600px] -translate-x-1/2 bg-[#3a78ad]/25" />
        <div className="relative mx-auto max-w-5xl">
          <InView className="m-in">
            <SectionTitle en="OUR EXPLORATION" title="承禾的未來探索" text="科技，讓生活更美好。這些是承禾正在關注與探索的方向。" />
          </InView>
          <div className="grid gap-5 sm:grid-cols-3">
            {FOCUS.map((f, i) => (
              <InView key={f.title} delay={i * 100} className="m-in">
                <div className="ft-glass ft-border-flow h-full rounded-2xl p-6">
                  <p className="text-3xl font-black text-[#8fd3ff]/40">0{i + 1}</p>
                  <h3 className="mt-2 text-lg font-bold text-white">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/65">{f.text}</p>
                </div>
              </InView>
            ))}
          </div>
          <InView delay={200} className="m-in">
            <div className="mt-14 text-center">
              <p className="ft-gradient-text text-2xl font-black sm:text-3xl">用科技，走進每一個日常。</p>
              <Link
                href="/#products"
                className="m-press mt-6 inline-block rounded-full border border-[#8fd3ff]/50 px-6 py-3 text-sm font-medium text-[#8fd3ff] transition-colors hover:bg-[#8fd3ff] hover:text-[#071427]"
              >
                看看承禾的產品 →
              </Link>
            </div>
          </InView>
        </div>
      </InView>
    </div>
  );
}

function SectionTitle({ en, title, text }: { en: string; title: string; text: string }) {
  return (
    <div className="mb-10 text-center">
      <p className="text-xs font-semibold tracking-[0.4em] text-[#8fd3ff]">{en}</p>
      <h2 className="mt-3 text-3xl font-black text-white sm:text-4xl">{title}</h2>
      <p className="mx-auto mt-4 max-w-2xl leading-relaxed text-white/60">{text}</p>
    </div>
  );
}
