"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { IMAGE_ACCEPT } from "@/lib/product-images";
import {
  MAX_STOCK,
  MAX_VARIANT_NAME,
  MAX_VARIANTS,
  MAX_VARIANT_GALLERY,
  MAX_VARIANT_SIZE,
  MAX_VARIANT_SPECS,
  MAX_VARIANT_WEIGHT,
  type ProductVariant,
  type VariantType,
  variantTypeLabel,
} from "@/lib/product-options";
import { uploadProductImage } from "@/lib/upload-image";
import GalleryEditor from "@/components/admin/gallery-editor";
import CustomPartsEditor from "@/components/admin/custom-parts-editor";

const inputClass =
  "rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-brand";

// 新增顏色時輪流用的預設色票
const DEFAULT_COLORS = ["#1c2331", "#f5f5f0", "#3a78ad", "#c0392b", "#7f8c8d", "#e6b450"];

type Row = ProductVariant & { key: string };

let nextKey = 0;
const toRow = (v: ProductVariant): Row => ({
  ...v,
  gallery: v.gallery ?? [],
  size: v.size ?? "",
  weight: v.weight ?? "",
  specs: v.specs ?? "",
  customBaseUrl: v.customBaseUrl ?? "",
  customParts: v.customParts ?? [],
  key: `v${nextKey++}`,
});

// 產品選項清單（顏色或款式）：每個選項有名稱、庫存、照片（選填），顏色另外有色票；
// 整份清單用 JSON 放進隱藏欄位送出
export default function VariantEditor({
  name,
  initial,
  type = "color",
  colorCustom = false,
  onChange,
}: {
  name: string;
  initial: ProductVariant[];
  // style = 款式：不顯示色票，前台用名稱和照片選
  type?: VariantType;
  // 產品有開「客製配色」時，每個款式多一區設定換色部位
  colorCustom?: boolean;
  // 選項變動時通知表單（用來顯示總庫存）
  onChange?: (variants: ProductVariant[]) => void;
}) {
  const isStyle = type === "style";
  const label = variantTypeLabel(type);
  const [rows, setRows] = useState<Row[]>(() => initial.map(toRow));
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const uploadTarget = useRef<string | null>(null);

  // 選項變動時通知表單；照片上傳要等一段時間，所以下面都用「最新的清單」來改，避免蓋掉上傳期間的其他修改
  useEffect(() => {
    onChange?.(rows);
  }, [rows, onChange]);

  function patch(key: string, values: Partial<ProductVariant>) {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...values } : r)));
  }

  function add() {
    setRows((prev) => [
      ...prev,
      toRow({ name: "", color: DEFAULT_COLORS[prev.length % DEFAULT_COLORS.length], stock: 0, imageUrl: "", gallery: [], size: "", weight: "", specs: "", customBaseUrl: "", customParts: [] }),
    ]);
  }

  function remove(key: string) {
    setRows((prev) => prev.filter((r) => r.key !== key));
  }

  function move(key: string, delta: -1 | 1) {
    setRows((prev) => {
      const i = prev.findIndex((r) => r.key === key);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  async function upload(file: File) {
    const key = uploadTarget.current;
    if (!key) return;
    setError("");
    setUploadingKey(key);
    const result = await uploadProductImage(file);
    setUploadingKey(null);
    if (result.url) patch(key, { imageUrl: result.url });
    else setError(result.error ?? "上傳失敗，請稍後再試。");
    if (fileRef.current) fileRef.current.value = "";
  }

  const payload = JSON.stringify(
    rows.map(({ name, color, stock, imageUrl, gallery, size, weight, specs, customBaseUrl, customParts }) => ({
      name,
      color,
      stock,
      imageUrl,
      gallery,
      size,
      weight,
      specs,
      customBaseUrl,
      customParts,
    })),
  );

  return (
    <div className="flex flex-col gap-3">
      <input type="hidden" name={name} value={payload} />
      <input
        ref={fileRef}
        type="file"
        accept={IMAGE_ACCEPT}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) upload(file);
        }}
      />

      {rows.length === 0 && (
        <p className="rounded-xl border border-dashed border-line px-4 py-3 text-xs text-ink/50">
          {isStyle
            ? "沒有分款式的話不用設定；有分款式時，每個款式可以分開記庫存，建議各放一張照片，前台會用照片讓客人選。"
            : "沒有分顏色的話不用設定；有分顏色時，每個顏色可以分開記庫存、放不同照片。"}
        </p>
      )}

      {rows.map((r, i) => (
        <div key={r.key} className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-cream/40 p-2.5">
          {!isStyle && (
            <label className="relative h-9 w-9 shrink-0 cursor-pointer overflow-hidden rounded-full border border-ink/15" title="選擇色票">
              <span className="absolute inset-0" style={{ backgroundColor: r.color }} />
              <input
                type="color"
                value={r.color}
                onChange={(e) => patch(r.key, { color: e.target.value })}
                aria-label={`${r.name || `第 ${i + 1} 個顏色`}的色票`}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </label>
          )}
          <input
            value={r.name}
            onChange={(e) => patch(r.key, { name: e.target.value })}
            maxLength={MAX_VARIANT_NAME}
            placeholder={isStyle ? "款式名稱，例如 貓咪款" : "顏色名稱，例如 霧面黑"}
            aria-label={`${label}名稱`}
            required
            className={`${inputClass} min-w-0 flex-1 basis-32`}
          />
          <label className="flex items-center gap-1.5 text-xs text-ink/60">
            庫存
            <input
              type="number"
              min={0}
              max={MAX_STOCK}
              step={1}
              value={r.stock}
              onChange={(e) => patch(r.key, { stock: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
              aria-label={`${r.name || `這個${label}`}的庫存`}
              className={`${inputClass} w-20`}
            />
          </label>
          <button
            type="button"
            onClick={() => {
              uploadTarget.current = r.key;
              fileRef.current?.click();
            }}
            disabled={uploadingKey !== null}
            title={r.imageUrl ? `更換這個${label}的照片` : `上傳這個${label}的照片（選填）`}
            className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-dashed border-ink/25 bg-white text-[10px] text-ink/50 hover:border-brand disabled:opacity-50"
          >
            {r.imageUrl ? (
              <Image src={r.imageUrl} alt="" fill unoptimized sizes="36px" className="object-cover" />
            ) : uploadingKey === r.key ? (
              "⋯"
            ) : (
              isStyle ? "封面" : "照片"
            )}
          </button>
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => move(r.key, -1)}
              disabled={i === 0}
              aria-label="往上移"
              className="rounded px-1.5 py-1 text-xs text-ink/50 hover:text-ink disabled:opacity-25"
            >
              ↑
            </button>
            <button
              type="button"
              onClick={() => move(r.key, 1)}
              disabled={i === rows.length - 1}
              aria-label="往下移"
              className="rounded px-1.5 py-1 text-xs text-ink/50 hover:text-ink disabled:opacity-25"
            >
              ↓
            </button>
            <button
              type="button"
              onClick={() => remove(r.key)}
              aria-label={`移除${r.name || `這個${label}`}`}
              className="rounded px-1.5 py-1 text-xs text-ink/50 hover:text-red-600"
            >
              ✕
            </button>
          </div>
          {r.imageUrl && (
            <button
              type="button"
              onClick={() => patch(r.key, { imageUrl: "" })}
              className="basis-full text-left text-[11px] text-ink/40 hover:text-red-600"
            >
              移除這個{label}的{isStyle ? "封面照" : "照片"}
            </button>
          )}
          {isStyle && (
            <div className="grid basis-full gap-2 border-t border-line/70 pt-2.5 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs text-ink/60">
                尺寸（選填）
                <input
                  value={r.size}
                  onChange={(e) => patch(r.key, { size: e.target.value })}
                  maxLength={MAX_VARIANT_SIZE}
                  placeholder="例如 4.5 × 3.2 × 1.2 cm"
                  className={inputClass}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-ink/60">
                淨重（選填）
                <input
                  value={r.weight}
                  onChange={(e) => patch(r.key, { weight: e.target.value })}
                  maxLength={MAX_VARIANT_WEIGHT}
                  placeholder="例如 18 g"
                  className={inputClass}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-ink/60 sm:col-span-2">
                其他規格（選填）
                <textarea
                  value={r.specs}
                  onChange={(e) => patch(r.key, { specs: e.target.value })}
                  maxLength={MAX_VARIANT_SPECS}
                  rows={2}
                  placeholder={"例如\n電池容量：200 mAh\n材質：ABS"}
                  className={`${inputClass} resize-y`}
                />
                <span className="text-[11px] text-ink/40">一行一項，產品頁會照著換行顯示</span>
              </label>
            </div>
          )}
          {isStyle && colorCustom && (
            <div className="basis-full border-t border-line/70 pt-2.5">
              <p className="mb-2 text-xs font-medium text-ink/70">客製配色</p>
              <CustomPartsEditor
                baseUrl={r.customBaseUrl || r.imageUrl}
                customBaseUrl={r.customBaseUrl}
                parts={r.customParts}
                onChange={(values) => patch(r.key, values)}
              />
            </div>
          )}
          {isStyle && (
            <div className="basis-full border-t border-line/70 pt-2.5">
              <p className="mb-2 text-xs font-medium text-ink/70">這個款式的更多照片</p>
              <GalleryEditor
                initial={r.gallery}
                max={MAX_VARIANT_GALLERY}
                onChange={(urls) => patch(r.key, { gallery: urls })}
                hint={`客人選到這個款式時，產品頁照片牆會顯示封面＋這些照片；最多 ${MAX_VARIANT_GALLERY} 張（加上封面共 ${MAX_VARIANT_GALLERY + 1} 張），可以一次選多張。`}
              />
            </div>
          )}
        </div>
      ))}

      {error && <p className="text-xs text-red-600">{error}</p>}
      {rows.length < MAX_VARIANTS && (
        <button
          type="button"
          onClick={add}
          className="self-start rounded-full border border-brand-navy px-4 py-1.5 text-xs font-medium text-brand-navy transition-colors hover:bg-brand-navy hover:text-white"
        >
          ＋ 新增{label}
        </button>
      )}
    </div>
  );
}
