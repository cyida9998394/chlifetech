"use client";

import Image from "next/image";
import { useState } from "react";
import CustomColorPreview from "@/components/custom-color-preview";
import PurchasePanel from "@/components/purchase-panel";
import type { ProductViewData } from "@/components/product-view";
import type { ShippingSettings } from "@/lib/order-options";
import {
  CUSTOM_LEAD_DAYS,
  ORIGINAL_COLOR,
  PALETTES,
  PALETTE_PHOTOS,
  colorHex,
  surchargeOf,
  type CustomSelection,
} from "@/lib/custom-colors";

// 獨立的客製配色頁：上面一張大預覽圖，下面選款式、選部位、一排色塊（像汽車官網的訂製頁）
export default function ColorConfigurator({
  product,
  initialStyle,
  shipping,
  closedMessage,
}: {
  product: ProductViewData;
  initialStyle?: string;
  shipping: ShippingSettings;
  // 官網購物還沒開放時的提示文字
  closedMessage?: string | null;
}) {
  // 只列出有設定換色部位的款式
  const styles = product.variants.filter((v) => v.customParts.length > 0);
  const [styleName, setStyleName] = useState(
    styles.some((v) => v.name === initialStyle) ? (initialStyle as string) : (styles[0]?.name ?? ""),
  );
  // 每個款式分開記選的顏色：款式 → 部位 → 顏色
  const [choices, setChoices] = useState<Record<string, Record<string, string>>>({});
  const [partIndex, setPartIndex] = useState(0);
  // 滑鼠移到色塊上時，上面先顯示那個顏色的名稱
  const [hovered, setHovered] = useState<string | null>(null);

  const variant = styles.find((v) => v.name === styleName) ?? styles[0];
  if (!variant || !product.colorCustom) return null;

  const parts = variant.customParts;
  const part = parts[Math.min(partIndex, parts.length - 1)];
  const choice = choices[variant.name] ?? {};
  // 已經選的顏色（照部位順序）；繩子這種沒有原色的部位還沒選時，先不能加入購物車
  const selections: CustomSelection[] = parts.flatMap((p) =>
    choice[p.label] && choice[p.label] !== ORIGINAL_COLOR ? [{ part: p.label, color: choice[p.label] }] : [],
  );
  const surcharge = surchargeOf(parts, selections, product.colorCustom.twoToneSurcharge);
  const custom = selections.length > 0;
  const missing = parts.find((p) => !PALETTES[p.palette].allowOriginal && !choice[p.label]);
  const allowOriginal = PALETTES[part.palette].allowOriginal;
  const current = choice[part.label] || (allowOriginal ? ORIGINAL_COLOR : "");
  const step = Math.min(partIndex, parts.length - 1);
  const layers = parts.flatMap((p) => {
    const color = choice[p.label];
    const hex = color && color !== ORIGINAL_COLOR ? colorHex(p.palette, color) : "";
    return p.maskUrl && hex ? [{ maskUrl: p.maskUrl, color: hex, lift: p.lift }] : [];
  });
  const baseUrl = variant.customBaseUrl || variant.imageUrl || product.imageUrl;
  // 選到有實物照片的色盤（繩子）時，大圖換成那張照片
  const palettePhoto = PALETTE_PHOTOS[part.palette];
  // 配色確認卡片：有實物照片的部位（繩子）用照片裁出選中的那一條
  const cordPart = parts.find((p) => PALETTE_PHOTOS[p.palette]);
  const cordPhoto = cordPart ? PALETTE_PHOTOS[cordPart.palette] : undefined;
  const cordRegion = cordPart && cordPhoto ? cordPhoto.regions[choice[cordPart.label]] : undefined;

  function pick(color: string) {
    setChoices((prev) => ({ ...prev, [variant.name]: { ...(prev[variant.name] ?? {}), [part.label]: color } }));
  }

  function reset() {
    setChoices((prev) => ({ ...prev, [variant.name]: {} }));
  }

  const swatches = [...(allowOriginal ? [{ name: ORIGINAL_COLOR, hex: "" }] : []), ...PALETTES[part.palette].colors];

  return (
    <div className="m-stagger-children mx-auto flex max-w-3xl flex-col gap-8">
      {/* 款式 */}
      {styles.length > 1 && (
        <div role="radiogroup" aria-label="選擇款式" className="flex flex-wrap justify-center gap-2">
          {styles.map((v) => (
            <button
              key={v.name}
              type="button"
              role="radio"
              aria-checked={v.name === variant.name}
              onClick={() => {
                setStyleName(v.name);
                setPartIndex(0);
              }}
              className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                v.name === variant.name ? "border-brand-navy bg-brand-navy text-white" : "border-line text-ink/70 hover:border-ink/30"
              }`}
            >
              {v.name}
            </button>
          ))}
        </div>
      )}

      {/* 大預覽圖；選繩子時換成五色繩子照片，框出選中的那條 */}
      <div className="relative mx-auto aspect-square w-full max-w-xl overflow-hidden rounded-3xl bg-gradient-to-b from-mist/60 to-white">
        {palettePhoto ? (
          <>
            <Image
              src={palettePhoto.src}
              alt={palettePhoto.alt}
              fill
              // 直接用高品質原檔，不再讓網站二次壓縮（繩子的編織紋路才清楚）
              unoptimized
              // 原照偏亮，稍微調暗讓繩子顏色比較飽和
              className="object-cover brightness-[0.88]"
            />
            {Object.entries(palettePhoto.regions).map(([name, r]) => {
              const selected = current === name;
              const dimmed = Boolean(current) && current !== ORIGINAL_COLOR && !selected;
              return (
                <button
                  key={name}
                  type="button"
                  aria-label={`選擇${part.label}：${name}`}
                  onClick={() => pick(name)}
                  className={`absolute rounded-2xl transition-all duration-200 ${
                    selected ? "ring-[3px] ring-brand-navy ring-offset-2 ring-offset-white/0" : "hover:bg-white/15"
                  } ${dimmed ? "bg-white/35" : ""}`}
                  style={{ left: `${r.left}%`, width: `${r.width}%`, top: `${palettePhoto.top}%`, height: `${palettePhoto.height}%` }}
                />
              );
            })}
            <p className="absolute inset-x-0 bottom-3 text-center text-xs text-ink/55">
              {!current ? `點選一條${part.label}` : current === ORIGINAL_COLOR ? `原色：維持這個款式原本的${part.label}` : `${part.label}：${current}`}
            </p>
          </>
        ) : (
          baseUrl && (
            <CustomColorPreview baseUrl={baseUrl} layers={layers} alt={`${product.name}（${variant.name}）配色預覽`} priority sizes="(min-width: 640px) 576px, 100vw" />
          )
        )}
        <span className="absolute top-4 left-4 rounded-full bg-white/85 px-3 py-1 text-xs font-medium text-brand-navy backdrop-blur">
          客製配色・接單製作
        </span>
      </div>

      {/* 部位：照順序一步一步選（① 主體 → ② 邊框 → ③ 繩子） */}
      <div className="flex flex-col items-center gap-6">
        <ol aria-label="配色步驟" className="flex w-full max-w-xl items-start">
          {parts.map((p, i) => {
            const active = i === step;
            const color = choice[p.label];
            const hex = color && color !== ORIGINAL_COLOR ? colorHex(p.palette, color) : "";
            const done = Boolean(color) || (i < step && PALETTES[p.palette].allowOriginal);
            const status = color ? color : PALETTES[p.palette].allowOriginal ? ORIGINAL_COLOR : "請選擇";
            return (
              <li key={p.label} className="relative flex flex-1 flex-col items-center">
                {/* 連接線：走過的步驟變深藍 */}
                {i > 0 && (
                  <span
                    aria-hidden
                    className={`absolute top-[22px] right-1/2 h-0.5 w-full -translate-y-1/2 transition-colors ${
                      i <= step ? "bg-brand-navy" : "bg-line"
                    }`}
                  />
                )}
                <button
                  type="button"
                  onClick={() => setPartIndex(i)}
                  aria-current={active ? "step" : undefined}
                  aria-label={`第 ${i + 1} 步：${p.label}（${status}）`}
                  className="group relative z-10 flex flex-col items-center gap-2"
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-full border-2 text-sm font-bold transition-all ${
                      active
                        ? "scale-110 border-brand-navy bg-brand-navy text-white shadow-lg shadow-brand-navy/25"
                        : done
                          ? "border-brand-navy bg-white text-brand-navy"
                          : "border-line bg-white text-ink/40 group-hover:border-ink/30"
                    }`}
                  >
                    {hex && !active ? (
                      <span className="h-7 w-7 rounded-full border border-ink/15" style={{ backgroundColor: hex }} />
                    ) : (
                      String(i + 1).padStart(2, "0")
                    )}
                  </span>
                  <span className="flex flex-col items-center">
                    <span className="text-[10px] font-medium tracking-[0.2em] text-ink/40">STEP {i + 1}</span>
                    <span className={`text-sm font-medium ${active ? "text-brand-navy" : "text-ink/70"}`}>{p.label}</span>
                    <span className={`text-xs ${status === "請選擇" ? "text-amber-700" : "text-ink/45"}`}>{status}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        {/* 顏色名稱＋一排色塊 */}
        <div className="flex flex-col items-center gap-3">
          <p className="text-xs font-medium tracking-[0.2em] text-ink/40">
            STEP {step + 1} / {parts.length}・選擇{part.label}顏色
          </p>
          <p className={`h-5 text-sm ${!hovered && !current ? "text-amber-700" : "text-ink/70"}`} aria-live="polite">
            {hovered ?? (current || "請選擇一個顏色")}
          </p>
          <div role="radiogroup" aria-label={`${part.label}的顏色`} className="flex flex-wrap justify-center gap-2.5">
            {swatches.map((c) => {
              const selected = current === c.name;
              return (
                <button
                  key={c.name}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={c.name}
                  title={`將${part.label}更改為：${c.name}`}
                  onClick={() => pick(c.name === ORIGINAL_COLOR ? "" : c.name)}
                  onMouseEnter={() => setHovered(c.name)}
                  onMouseLeave={() => setHovered(null)}
                  className={`h-11 w-11 rounded-full p-0.5 transition-shadow ${
                    selected ? "ring-2 ring-brand-navy ring-offset-2" : "hover:ring-2 hover:ring-ink/20 hover:ring-offset-2"
                  }`}
                >
                  {c.hex ? (
                    <span
                      className="block h-full w-full rounded-full border border-ink/15 shadow-inner"
                      style={{ background: `linear-gradient(135deg, ${c.hex} 0%, ${c.hex} 55%, rgba(0,0,0,0.12) 100%), ${c.hex}` }}
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center rounded-full border border-dashed border-ink/30 text-[11px] font-medium text-ink/60">
                      原色
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {!part.maskUrl && !palettePhoto && <p className="text-xs text-ink/40">{part.label}沒有預覽圖，實際顏色請參考色塊。</p>}

          {/* 上一步／下一步 */}
          <div className="mt-2 flex items-center gap-3">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setPartIndex(step - 1)}
                className="rounded-full border border-line px-4 py-2 text-sm text-ink/60 transition-colors hover:border-ink/30 hover:text-ink"
              >
                ← 上一步
              </button>
            )}
            {step < parts.length - 1 ? (
              <button
                type="button"
                onClick={() => setPartIndex(step + 1)}
                className="rounded-full bg-brand-navy px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-navy/85"
              >
                下一步：{parts[step + 1].label} →
              </button>
            ) : (
              <span className={`text-sm ${missing ? "text-amber-700" : "text-brand-navy"}`}>
                {missing
                  ? `還差${missing.label}顏色`
                  : product.colorCustom.orderable
                    ? "配色完成，可以加入購物車了"
                    : "配色完成！客製款即將開放訂購"}
              </span>
            )}
          </div>
        </div>

      </div>

      {/* 配色確認：加入購物車前，再看一次配好的樣子 */}
      <section aria-label="配色確認" className="mx-auto w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-line bg-cream/70 px-5 py-2.5">
          <div className="flex items-center gap-2.5">
            <span aria-hidden className="h-3 w-1 rounded-full bg-brand" />
            <p className="text-xs font-medium tracking-[0.2em] text-ink/60">配色確認</p>
          </div>
          {custom && (
            <button type="button" onClick={reset} className="text-xs text-ink/50 underline underline-offset-4 hover:text-ink">
              全部重選
            </button>
          )}
        </div>
        <div className="flex flex-col gap-4 p-5 sm:flex-row">
          <div className="flex shrink-0 gap-2">
            {/* 外殼配色的成品預覽 */}
            <figure className="flex flex-col items-center gap-1">
              <div className="relative h-28 w-28 overflow-hidden rounded-xl bg-mist">
                {baseUrl && <CustomColorPreview baseUrl={baseUrl} layers={layers} alt={`${variant.name}配色`} sizes="112px" />}
              </div>
              <figcaption className="text-[11px] text-ink/45">外殼</figcaption>
            </figure>
            {/* 選中的繩子特寫：從五色照片裁出那一條 */}
            {cordPart && (
              <figure className="flex flex-col items-center gap-1">
                {cordRegion && cordPhoto ? (
                  <div
                    role="img"
                    aria-label={`${cordPart.label}：${choice[cordPart.label]}`}
                    className="h-28 w-28 rounded-xl bg-mist bg-no-repeat brightness-[0.88]"
                    style={{
                      backgroundImage: `url("${cordPhoto.src}")`,
                      backgroundSize: `${(100 / cordRegion.width) * 100}% auto`,
                      backgroundPosition: `${(cordRegion.left / (100 - cordRegion.width)) * 100}% 62%`,
                    }}
                  />
                ) : (
                  <div className="flex h-28 w-28 items-center justify-center rounded-xl border border-dashed border-amber-300 bg-amber-50/60 px-2 text-center text-[11px] text-amber-700">
                    還沒選{cordPart.label}
                  </div>
                )}
                <figcaption className="text-[11px] text-ink/45">{cordPart.label}</figcaption>
              </figure>
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2 text-sm">
            <p className="font-bold text-ink">{variant.name}</p>
            <dl className="flex flex-col gap-1">
              {parts.map((p) => {
                const color = choice[p.label] || (PALETTES[p.palette].allowOriginal ? ORIGINAL_COLOR : "請選擇");
                const hex = color !== ORIGINAL_COLOR ? colorHex(p.palette, color) : "";
                return (
                  <div key={p.label} className="flex items-center gap-2">
                    <dt className="w-28 shrink-0 whitespace-nowrap text-ink/50">{p.label}</dt>
                    <dd className={`flex items-center gap-1.5 ${color === "請選擇" ? "text-amber-700" : "text-ink"}`}>
                      {hex && <span className="h-3 w-3 rounded-full border border-ink/20" style={{ backgroundColor: hex }} />}
                      {color}
                    </dd>
                  </div>
                );
              })}
            </dl>
            {surcharge > 0 && <p className="text-xs text-brand-navy">雙色配色 +NT${surcharge.toLocaleString()}</p>}
          </div>
        </div>
        <p className="border-t border-line px-5 py-3 text-xs leading-relaxed text-ink/55">
          在這裡配色的都是客製款，接單後另外製作，約需 {CUSTOM_LEAD_DAYS} 個工作天，不受庫存限制；想直接買原色現貨，請回商品頁購買。預覽圖為示意，實際顏色會因螢幕和線材批次略有差異。
        </p>
      </section>

      {/* 價格和購買：跟產品頁同一套 */}
      <div className="mx-auto w-full max-w-xl">
        <PurchasePanel
          productId={product.id}
          price={product.price + surcharge}
          originalPrice={product.originalPrice > 0 ? product.originalPrice + surcharge : 0}
          surcharge={surcharge}
          options={Object.fromEntries(selections.map((s) => [s.part, s.color]))}
          shopeeUrl={product.shopeeUrl}
          purchaseMode={product.purchaseMode}
          variantName={variant.name}
          customColor=""
          // 客製頁一定要選繩子，買的都是客製款：接單製作、不看庫存
          stock={10}
          madeToOrder
          blockedMessage={
            closedMessage
              ? closedMessage
              : !product.colorCustom.orderable
                ? "客製款即將開放訂購"
                : missing
                  ? `請先選擇${missing.label}顏色`
                  : null
          }
          shipping={shipping}
        />
      </div>
    </div>
  );
}
