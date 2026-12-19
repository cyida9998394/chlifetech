"use client";

import { useState } from "react";
import { ColorOptions, DEFAULT_CUSTOM_COLOR, ProductImages, type ColorSelection } from "@/components/product-gallery";
import PurchasePanel from "@/components/purchase-panel";
import ShareButton from "@/components/share-button";
import Link from "next/link";
import { CUSTOM_LEAD_DAYS, ORIGINAL_COLOR, type CustomPart } from "@/lib/custom-colors";
import type { ShippingSettings } from "@/lib/order-options";

export type ProductViewData = {
  id: string;
  // 產品編號（不含 #），新產品在儲存前還沒有
  productNo: string;
  name: string;
  summary: string;
  tags: string[];
  price: number;
  // 原價，比售價高時顯示「特價商品」
  originalPrice: number;
  // 沒有分顏色時的庫存（有分顏色時看各顏色的庫存）
  stock: number;
  imageUrl: string;
  gallery: string[];
  variants: {
    name: string;
    color: string;
    stock: number;
    imageUrl: string;
    gallery: string[];
    size: string;
    weight: string;
    specs: string;
    // 客製配色：遮罩對齊的照片（空白 = 封面照）和換色部位
    customBaseUrl: string;
    customParts: CustomPart[];
    // 款式底下再分顏色（沒有就是空的）
    colors: { name: string; color: string; stock: number; imageUrl: string }[];
  }[];
  // 客製配色有開啟時才有值
  // orderable：開放客製款下單（關閉時只能配色看效果）
  colorCustom: { twoToneSurcharge: number; orderable: boolean } | null;
  // color = 用色票選、style = 用名稱和照片選（例如不同造型）
  variantType: "color" | "style";
  // 後台勾了「較長備貨」，名稱旁邊顯示標籤
  longLeadTime: boolean;
  customizer: { baseUrl: string; maskUrl: string } | null;
  shopeeUrl: string | null;
  // website = 加入購物車、shopee = 直接到蝦皮買
  purchaseMode: "website" | "shopee";
  // 已經清過的詳細介紹 HTML
  articleHtml: string;
};

// 產品頁的內容：前台產品頁和後台「預覽」共用，兩邊看起來才會一模一樣
// 左邊是照片牆，右邊是名稱、顏色、價格和購買；選的顏色兩邊共用
export default function ProductView({
  product,
  preview,
  shipping,
  closedMessage,
}: {
  product: ProductViewData;
  preview?: boolean;
  // 官網購物還沒開放時的提示文字（加入購物車會鎖住）
  closedMessage?: string | null;
  // 後台的運費設定，產品頁用來估算金額
  shipping?: ShippingSettings;
}) {
  const { variants, customizer } = product;
  // 沒有顏色但有客製化時直接選自訂
  const [selected, setSelected] = useState<ColorSelection>(variants.length === 0 && customizer ? "custom" : 0);
  // 第一次進來，第一個款式有分顏色時預設選第一個有庫存的顏色
  const firstColors = variants[0]?.colors ?? [];
  const [customColor, setCustomColor] = useState(DEFAULT_CUSTOM_COLOR);
  // 款式底下的顏色（選的是第幾個）；換款式時重選
  const [colorIndex, setColorIndex] = useState(() => Math.max(0, firstColors.findIndex((c) => c.stock > 0)));

  const custom = selected === "custom" && customizer ? customizer : null;
  const variant = typeof selected === "number" ? variants[selected] : undefined;
  // 自訂顏色用總庫存；有選顏色用那個顏色的庫存
  const totalStock = variants.length > 0 ? variants.reduce((sum, v) => sum + v.stock, 0) : product.stock;
  const subColors = variant?.colors ?? [];
  const subColor = subColors.length > 0 ? subColors[Math.min(colorIndex, subColors.length - 1)] : undefined;
  const stock = custom ? totalStock : subColor ? subColor.stock : variant ? variant.stock : product.stock;

  // 換款式時，預設選第一個還有庫存的顏色
  function selectVariant(selection: ColorSelection) {
    setSelected(selection);
    const next = typeof selection === "number" ? variants[selection]?.colors ?? [] : [];
    setColorIndex(Math.max(0, next.findIndex((c) => c.stock > 0)));
  }
  // 選到的顏色有自己的照片就用那張當主圖
  const heroUrl = (!custom && subColor?.imageUrl) || variant?.imageUrl || product.imageUrl;

  // 客製配色在獨立的頁面選；產品頁只放入口（這個款式有設定換色部位才顯示）
  const canCustomize = Boolean(product.colorCustom && variant && variant.customParts.length > 0);
  // 選到的顏色／款式有自己的照片就只顯示那一款的，否則用產品共用的照片
  const gallery = variant && variant.gallery.length > 0 ? variant.gallery : product.gallery;

  return (
    <>
      <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-start lg:gap-12">
        {/* 電腦版左右兩邊都固定在畫面上：比較短的那一邊會停住，捲到底時兩邊一起結束，不會一高一低 */}
        <div className="md:sticky md:top-28">
          <ProductImages
            name={product.name}
            heroUrl={heroUrl}
            heroAlt={variant ? `${product.name}（${[variant.name, subColor?.name].filter(Boolean).join("・")}）` : product.name}
            gallery={gallery}
            customizer={custom}
            customColor={customColor}
            featured={Boolean(!custom && subColor?.imageUrl && subColor.stock > 0)}
          />
        </div>

        {/* 電腦版右邊固定在畫面上，往下看照片時名稱和購買按鈕一直都在 */}
        <div className="m-stagger-children flex flex-col gap-6 md:sticky md:top-28">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium tracking-[0.3em] text-ink/40">PRODUCT</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <h1 className="text-2xl font-black text-ink sm:text-3xl">{product.name || "（未命名產品）"}</h1>
                  {product.longLeadTime && (
                    <span className="shrink-0 rounded-md border border-brand-navy px-2 py-0.5 text-xs font-medium text-brand-navy">
                      較長備貨
                    </span>
                  )}
                </div>
              </div>
              <ShareButton title={product.name} />
            </div>
            {product.summary && <p className="mt-3 leading-relaxed text-ink/70">{product.summary}</p>}
            {product.productNo && (
              <p className="mt-2 text-xs tabular-nums text-ink/45">商品編號 #{product.productNo}</p>
            )}
          </div>

          <ColorOptions
            variants={variants}
            variantType={product.variantType}
            customizer={customizer}
            selected={selected}
            onSelect={selectVariant}
            customColor={customColor}
            onCustomColor={setCustomColor}
          />

          {!custom && subColors.length > 0 && (
            <div>
              <div role="radiogroup" aria-label="選擇顏色" className="flex flex-wrap gap-2">
                {subColors.map((c, i) => {
                  const active = subColor?.name === c.name;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-label={c.stock === 0 ? `${c.name}（缺貨）` : c.name}
                      title={c.name}
                      onClick={() => setColorIndex(i)}
                      className={`relative h-10 rounded-full border-2 p-0.5 transition-colors ${c.name === ORIGINAL_COLOR ? "px-0.5" : "w-10"} ${
                        active ? "border-brand-navy" : "border-transparent hover:border-ink/25"
                      }`}
                    >
                      {c.name === ORIGINAL_COLOR ? (
                        <span className="flex h-full items-center rounded-full border border-ink/25 bg-white px-3 text-xs font-medium text-ink">原色</span>
                      ) : (
                        <span className="block h-full w-full rounded-full border border-ink/15" style={{ backgroundColor: c.color }} />
                      )}
                      {c.stock === 0 && (
                        <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                          <span className="h-px w-9 rotate-45 bg-ink/60" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-sm text-ink/60">
                顏色：<span className="font-medium text-ink">{subColor?.name}</span>
                {subColor && subColor.stock === 0 && <span className="ml-2 text-xs text-red-600">此顏色缺貨</span>}
              </p>
            </div>
          )}

          {canCustomize && variant && (
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-brand-navy/30 bg-gradient-to-r from-brand-soft/70 to-white px-5 py-4">
              <div>
                <p className="text-sm font-bold text-ink">想自己配色？</p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink/55">
                  外殼、邊框、繩子都能換色，即時看到配色效果。客製款約需 {CUSTOM_LEAD_DAYS} 個工作天製作。
                </p>
              </div>
              {preview ? (
                <span className="shrink-0 rounded-full bg-brand-navy/60 px-4 py-2 text-sm font-medium text-white">客製配色</span>
              ) : (
                <Link
                  href={`/products/${product.id}/customize?style=${encodeURIComponent(variant.name)}`}
                  className="shrink-0 rounded-full bg-brand-navy px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-navy/85"
                >
                  客製配色 →
                </Link>
              )}
            </div>
          )}

          <PurchasePanel
            productId={product.id}
            price={product.price}
            originalPrice={product.originalPrice}
            shopeeUrl={product.shopeeUrl}
            purchaseMode={product.purchaseMode}
            variantName={custom ? "" : (variant?.name ?? "")}
            colorName={custom ? "" : (subColor?.name ?? "")}
            customColor={custom ? customColor : ""}
            stock={stock}
            preview={preview}
            shipping={shipping}
            blockedMessage={closedMessage}
          />

          {product.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {product.tags.map((tag) => (
                <span key={tag} className="rounded-full border border-ink/50 px-3 py-1 text-xs text-ink">
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {product.articleHtml && (
        <div className="mx-auto mt-16 max-w-3xl border-t border-line pt-10">
          <div className="rich-text" dangerouslySetInnerHTML={{ __html: product.articleHtml }} />
        </div>
      )}
    </>
  );
}
