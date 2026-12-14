import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  BulbIcon,
  HeartIcon,
  HomeIcon,
  LeafIcon,
} from "@/components/icons";
import HandDrawnUnderline from "@/components/hand-drawn-underline";
import NewsletterForm from "@/components/newsletter-form";
import Parallax from "@/components/parallax";
import InView from "@/components/motion/in-view";
import SpotlightArea from "@/components/motion/spotlight";
import FadeImage from "@/components/motion/fade-image";
import MouseParallax from "@/components/motion/mouse-parallax";
import FutureLabEntry from "@/components/future-lab-entry";
import StoriesEntry from "@/components/stories/stories-entry";
import ColorDots from "@/components/color-dots";
import { getHomeProducts, type HomeProduct } from "@/lib/home-products";

const features = [
  {
    icon: LeafIcon,
    title: "精選好物",
    desc: "嚴選實用．質感設計",
  },
  {
    icon: HomeIcon,
    title: "貼近日常",
    desc: "從日常需求出發",
  },
  {
    icon: BulbIcon,
    title: "創新科技",
    desc: "探索科技更多可能",
  },
  {
    icon: HeartIcon,
    title: "質感生活",
    desc: "讓好設計融入生活",
  },
];

// Hero 的淡淡大泡泡：位置、大小、速度、晃動方向、透明度
const BUBBLES = [
  { left: "38%", top: "58%", size: 220, dur: "28s", delay: "0s", bx: "22px", alpha: 0.55 },
  { left: "6%", top: "62%", size: 140, dur: "24s", delay: "-6s", bx: "-16px", alpha: 0.45 },
  { left: "58%", top: "8%", size: 260, dur: "34s", delay: "-12s", bx: "18px", alpha: 0.35 },
  { left: "82%", top: "48%", size: 170, dur: "26s", delay: "-3s", bx: "-20px", alpha: 0.45 },
  { left: "26%", top: "6%", size: 90, dur: "20s", delay: "-9s", bx: "14px", alpha: 0.5 },
  { left: "70%", top: "72%", size: 110, dur: "22s", delay: "-15s", bx: "-12px", alpha: 0.4 },
];

// 產品卡片的圖片區塊：照片、編號、名稱和一句話介紹
function ProductCardImage({ p }: { p: HomeProduct }) {
  return (
    <SpotlightArea
      className={`m-zoom relative flex aspect-[4/5] flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br p-4 ${p.image}`}
    >
      {p.photo && (
        <FadeImage
          src={p.photo}
          alt={p.name}
          fill
          // 後台填的外部圖片網址不經過 Next.js 圖片最佳化
          unoptimized={p.photo.startsWith("https://")}
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover"
        />
      )}
      <div className="relative flex items-start justify-between">
        <span className="m-tick text-xs font-semibold tracking-widest text-white/80 drop-shadow-sm">
          {p.no}
        </span>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm transition-transform group-hover:translate-x-0.5">
          <ArrowRightIcon className="h-4 w-4" />
        </span>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
      <div className="relative">
        {p.title && (
          <p className="text-xs font-medium text-white/70">
            {p.name}
          </p>
        )}
        <p className="mt-1 text-base font-bold text-white">
          {p.title || p.name}
        </p>
        <p className="mt-1 text-sm text-white/70">{p.desc}</p>
      </div>
    </SpotlightArea>
  );
}

export default async function Home() {
  const products = await getHomeProducts();

  return (
    <>
      {/* Hero：保留原本照片，上面疊柔和流動漸層、光暈和漂浮元素；離開畫面時暫停 */}
      <InView as="section" className="relative overflow-hidden border-b border-line">
        <Parallax speed={0.15}>
          <Image
            src="/hero-banner.webp"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-[60%_center]"
          />
        </Parallax>
        <div className="absolute inset-y-0 left-0 w-full bg-gradient-to-r from-white/95 via-white/60 to-transparent md:w-3/5" />
        {/* 柔和漸層緩慢流動＋光暈＋漂浮元素（都在照片上方、文字下方） */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="m-wash opacity-70"
            style={{
              background:
                "radial-gradient(40% 50% at 30% 40%, rgba(230,238,247,0.75), transparent 70%), radial-gradient(35% 45% at 70% 60%, rgba(250,248,244,0.6), transparent 70%)",
            }}
          />
          <div className="m-glow top-[8%] left-[4%] h-72 w-72 bg-brand-soft" />
          <div className="m-glow right-[10%] bottom-[-10%] h-80 w-80 bg-[#f3e9dc]" style={{ animationDelay: "-4s" }} />
          {/* 很淡的大泡泡（手機只留前 3 顆） */}
          {BUBBLES.map((b, i) => (
            <span
              key={i}
              className="m-bubble"
              style={
                {
                  left: b.left,
                  top: b.top,
                  width: b.size,
                  height: b.size,
                  "--dur": b.dur,
                  "--delay": b.delay,
                  "--bx": b.bx,
                  "--alpha": b.alpha,
                } as React.CSSProperties
              }
            />
          ))}
          <span className="m-float top-[22%] left-[46%] h-2.5 w-2.5 rounded-full bg-brand/40" style={{ "--dur": "11s" } as React.CSSProperties} />
          <span className="m-float top-[64%] left-[40%] h-4 w-4 rounded-full border border-brand/30" style={{ "--dur": "14s", "--delay": "-3s", "--fx": "-8px" } as React.CSSProperties} />
          <span className="m-float top-[30%] left-[8%] h-1.5 w-1.5 rounded-full bg-ink/25" style={{ "--dur": "9s", "--delay": "-5s" } as React.CSSProperties} />
        </div>

        <MouseParallax className="relative">
          <div className="relative mx-auto grid max-w-7xl gap-10 px-6 py-20 md:grid-cols-2 md:py-28 lg:px-10">
            {/* 主標題逐行淡入上浮 */}
            <InView className="m-lines flex flex-col justify-center">
              <p className="text-xs font-medium tracking-[0.3em] text-ink/50">
                <span className="m-line block" style={{ "--i": 0 } as React.CSSProperties}>TECHNOLOGY</span>
                <span className="m-line block" style={{ "--i": 1 } as React.CSSProperties}>FOR A BRIGHTER</span>
                <span className="m-line block" style={{ "--i": 2 } as React.CSSProperties}>EVERYDAY</span>
              </p>
              <h1 className="mt-6 text-4xl font-black leading-tight text-ink sm:text-5xl">
                <span className="m-line block" style={{ "--i": 3 } as React.CSSProperties}>科技，</span>
                <span className="m-line block" style={{ "--i": 4 } as React.CSSProperties}>讓生活更美好。</span>
              </h1>
              <p className="m-line mt-5 text-base text-ink/60" style={{ "--i": 5 } as React.CSSProperties}>
                用科技，走進每一個日常。
              </p>
              <span className="m-line mt-8 block" style={{ "--i": 6 } as React.CSSProperties}>
                <Link
                  href="#products"
                  className="m-lift m-press m-shine group inline-flex w-fit items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-ink/85"
                >
                  探索我們的世界
                  <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </span>

              <div className="m-line mt-16 flex items-center gap-4" style={{ "--i": 7 } as React.CSSProperties}>
                <span className="h-px w-10 bg-ink/30" />
                <p className="text-xs tracking-[0.25em] text-ink/50">
                  SIMPLE · TECH · LOVELY · LIFE
                </p>
              </div>
            </InView>

            {/* 手寫標語：輕微的滑鼠視差 */}
            <div className="relative hidden md:block">
              <div
                className="absolute -right-28 top-16"
                style={{ transform: "translate3d(calc(var(--mx) * 10px), calc(var(--my) * 8px), 0)", transition: "transform 0.6s ease-out" }}
              >
                <InView delay={700} className="m-in m-from-right -rotate-6">
                  <p className="font-kurewa text-2xl leading-relaxed text-ink/80 lg:text-3xl">
                    讓科技，
                    <br />
                    陪伴每一個美好的日常。
                  </p>
                  <HandDrawnUnderline className="-mt-3 h-6 w-full text-ink/70" />
                </InView>
              </div>
            </div>
          </div>
        </MouseParallax>
      </InView>

      {/* Feature strip */}
      <section className="border-b border-line bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-y divide-line px-6 lg:grid-cols-4 lg:divide-x lg:divide-y-0 lg:px-10">
          {features.map(({ icon: Icon, title, desc }, i) => (
            <InView
              key={title}
              delay={i * 120}
              className="m-in m-feature flex flex-col items-center gap-3 px-4 py-10 text-center"
            >
              <span className="m-feature-icon m-draw inline-flex">
                <Icon className="h-7 w-7 text-ink/80" />
              </span>
              <p className="text-sm font-semibold text-ink">{title}</p>
              <p className="text-xs text-ink/50">{desc}</p>
            </InView>
          ))}
        </div>
      </section>

      {/* Featured products */}
      <section id="products" className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <InView className="m-in">
            <p className="text-xs font-medium tracking-[0.3em] text-ink/40">
              FEATURED PRODUCTS
            </p>
            <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-2xl font-black text-ink sm:text-3xl">
                最近，我們找到這些有趣的東西。
              </h2>
              <Link
                href="#products"
                className="text-sm font-medium text-ink underline underline-offset-4"
              >
                查看全部商品 →
              </Link>
            </div>
          </InView>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p, i) => (
              <InView key={p.no} delay={i * 110} className="m-in group flex flex-col">
                {/* 資料庫的產品點圖片會進到產品頁；Hover 時卡片浮起、柔和陰影、照片放大 */}
                {p.href ? (
                  <Link href={p.href} aria-label={`查看「${p.name}」的產品介紹`} className="m-card block rounded-2xl">
                    <ProductCardImage p={p} />
                  </Link>
                ) : (
                  <div className="m-card rounded-2xl">
                    <ProductCardImage p={p} />
                  </div>
                )}
                <div className="mt-4">
                  <div className="flex flex-wrap gap-2">
                    {p.tags.map((tag) => (
                      <span
                        key={tag}
                        className="m-tag rounded-full border border-ink/50 px-3 py-1 text-xs text-ink"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  {p.colors && p.colors.length > 0 && (
                    <div className="mt-3">
                      <ColorDots variants={p.colors} variantType={p.variantType} size="md" />
                    </div>
                  )}
                  {/* 官網只做產品介紹，要購買就連到蝦皮 */}
                  {p.shopeeUrl && (
                    <a
                      href={p.shopeeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-orange-600 px-4 py-1.5 text-sm font-medium text-orange-700 transition-colors hover:bg-orange-700 hover:text-white"
                    >
                      到蝦皮購買 <span aria-hidden>↗</span>
                    </a>
                  )}
                </div>
              </InView>
            ))}
          </div>
        </div>
      </section>

      {/* About */}
      <InView as="section" id="about" className="relative overflow-hidden border-t border-line bg-cream py-12 lg:py-14">
        <Parallax speed={0.1}>
          <Image
            src="/about-bg.webp"
            alt=""
            fill
            sizes="100vw"
            className="object-cover"
          />
        </Parallax>

        {/* 淡淡的灰藍底色，和上方白色的商品區分開 */}
        <div aria-hidden className="absolute inset-0 bg-mist/45" />

        <div className="relative mx-auto grid max-w-7xl gap-10 px-6 md:grid-cols-[1fr_auto] md:items-center lg:px-10">
          <InView className="m-in m-from-left m-lines">
            <p className="m-line text-xs font-medium tracking-[0.3em] text-ink/40" style={{ "--i": 0 } as React.CSSProperties}>
              ABOUT US
            </p>
            <h2 className="m-line mt-4 text-3xl font-black text-ink" style={{ "--i": 1 } as React.CSSProperties}>關於我們</h2>
            <p className="m-line mt-5 max-w-lg text-sm leading-7 text-ink/60" style={{ "--i": 2 } as React.CSSProperties}>
              我們是一個小而專注的科技工作室。
              <br />
              從生活中的小需求出發，探索實用、有趣且具有設計感的科技產品。
            </p>
            <p className="mt-5 max-w-lg text-sm leading-7 text-ink/60">
              <span className="m-line block" style={{ "--i": 3 } as React.CSSProperties}>讓科技簡單一點，</span>
              <span className="m-line block" style={{ "--i": 4 } as React.CSSProperties}>也讓生活更好一點。</span>
            </p>
          </InView>

          <InView delay={250} className="m-in m-from-right hidden text-right text-xs leading-loose tracking-[0.25em] text-ink/40 md:block">
            SIMPLE
            <br />
            TECH
            <br />
            LOVELY
            <br />
            LIFE
          </InView>
        </div>
      </InView>

      {/* 未來科技研究室入口 */}
      {/* 職場鬼故事入口 */}
      <StoriesEntry />

      <FutureLabEntry />

      {/* Newsletter CTA */}
      <InView as="section" id="news" className="relative overflow-hidden bg-ink">
        <Parallax speed={0.15}>
          <Image
            src="/city-banner.webp"
            alt=""
            fill
            sizes="100vw"
            className="object-cover"
          />
        </Parallax>
        <div className="absolute inset-0 bg-white/10" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/25 to-black/15" />
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="m-wash opacity-60"
            style={{
              background:
                "radial-gradient(35% 60% at 25% 50%, rgba(143,211,255,0.22), transparent 70%), radial-gradient(30% 50% at 75% 40%, rgba(255,255,255,0.14), transparent 70%)",
            }}
          />
        </div>
        <div className="relative mx-auto flex max-w-7xl flex-col gap-8 px-6 py-20 sm:flex-row sm:items-center sm:justify-between lg:px-10">
          <InView className="m-in">
            <p className="font-kurewa text-3xl font-bold text-white sm:text-4xl">
              探索更多生活的可能
            </p>
            <p className="mt-4 text-xs tracking-[0.25em] text-white/60">
              MORE TECH
              <br />
              A BRIGHTER EVERYDAY.
            </p>
          </InView>

          <InView delay={150} className="m-in flex w-full flex-col items-start gap-3 sm:w-auto sm:items-end">
            <div id="subscribe" />
            <NewsletterForm />
            <p className="text-xs text-white/60">
              搶先收到新品上市通知，與我們一起發現更好的生活。
            </p>
          </InView>
        </div>
      </InView>
    </>
  );
}
