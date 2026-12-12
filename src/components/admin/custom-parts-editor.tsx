"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import CustomColorPreview from "@/components/custom-color-preview";
import { IMAGE_ACCEPT } from "@/lib/product-images";
import { uploadProductImage } from "@/lib/upload-image";
import {
  MAX_CUSTOM_PARTS,
  MAX_LIFT,
  MAX_PART_LABEL,
  ORIGINAL_COLOR,
  PALETTES,
  PALETTE_KEYS,
  colorHex,
  type CustomPart,
} from "@/lib/custom-colors";

const inputClass =
  "rounded-lg border border-line bg-white px-2.5 py-1.5 text-sm text-ink outline-none transition-colors focus:border-brand";

// 後台：一個款式的換色部位（名稱、色盤、遮罩、調亮倍數），旁邊可以直接試色看遮罩對不對
export default function CustomPartsEditor({
  baseUrl,
  customBaseUrl,
  parts,
  onChange,
}: {
  // 預覽用的照片：有設定客製預覽照片就用它，否則用封面照
  baseUrl: string;
  customBaseUrl: string;
  parts: CustomPart[];
  onChange: (values: { customBaseUrl?: string; customParts?: CustomPart[] }) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  // 上傳目標："base" = 款式的客製預覽照片、"mask:0" = 第 0 個部位的遮罩
  const uploadTarget = useRef<string | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [error, setError] = useState("");
  // 試色：部位名稱 → 顏色名稱（只在這個畫面用，不會存）
  const [test, setTest] = useState<Record<string, string>>({});

  function setParts(next: CustomPart[]) {
    onChange({ customParts: next });
  }

  function patch(i: number, values: Partial<CustomPart>) {
    setParts(parts.map((p, j) => (j === i ? { ...p, ...values } : p)));
  }

  async function upload(file: File) {
    const target = uploadTarget.current;
    if (target === null) return;
    setError("");
    setUploading(target);
    const result = await uploadProductImage(file);
    setUploading(null);
    if (fileRef.current) fileRef.current.value = "";
    if (!result.url) {
      setError(result.error ?? "上傳失敗，請稍後再試。");
      return;
    }
    if (target === "base") onChange({ customBaseUrl: result.url });
    else patch(Number(target.split(":")[1]), { maskUrl: result.url });
  }

  function pick(target: string) {
    uploadTarget.current = target;
    fileRef.current?.click();
  }

  const layers = parts.flatMap((p) => {
    const hex = test[p.label] ? colorHex(p.palette, test[p.label]) : "";
    return p.maskUrl && hex ? [{ maskUrl: p.maskUrl, color: hex, lift: p.lift }] : [];
  });

  return (
    <div className="flex flex-col gap-3">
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

      <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
        <div className="flex flex-col gap-1.5">
          <div className="relative aspect-square overflow-hidden rounded-lg border border-line bg-mist">
            {baseUrl ? (
              <CustomColorPreview baseUrl={baseUrl} layers={layers} alt="客製配色預覽" sizes="160px" />
            ) : (
              <span className="flex h-full items-center justify-center text-[11px] text-ink/40">先上傳封面照</span>
            )}
          </div>
          <button type="button" onClick={() => pick("base")} disabled={uploading !== null} className="text-left text-[11px] text-brand-navy underline underline-offset-2 disabled:opacity-50">
            {uploading === "base" ? "上傳中⋯" : customBaseUrl ? "更換預覽照片" : "另外指定預覽照片（選填）"}
          </button>
          {customBaseUrl && (
            <button type="button" onClick={() => onChange({ customBaseUrl: "" })} className="text-left text-[11px] text-ink/40 hover:text-red-600">
              改回用封面照
            </button>
          )}
          <p className="text-[11px] leading-relaxed text-ink/40">遮罩要跟這張照片同尺寸、位置對齊。</p>
        </div>

        <div className="flex flex-col gap-2">
          {parts.length === 0 && (
            <p className="rounded-lg border border-dashed border-line px-3 py-2 text-xs text-ink/50">
              還沒有換色部位。例如「主體」「螢幕邊框」用線材色盤，「繩子」用繩子色盤。
            </p>
          )}
          {parts.map((p, i) => (
            <div key={i} className="flex flex-col gap-2 rounded-lg border border-line bg-white p-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={p.label}
                  onChange={(e) => patch(i, { label: e.target.value })}
                  maxLength={MAX_PART_LABEL}
                  placeholder="部位名稱，例如 主體"
                  aria-label="部位名稱"
                  className={`${inputClass} w-32`}
                />
                <select value={p.palette} onChange={(e) => patch(i, { palette: e.target.value as CustomPart["palette"] })} aria-label="色盤" className={inputClass}>
                  {PALETTE_KEYS.map((k) => (
                    <option key={k} value={k}>
                      {PALETTES[k].label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => pick(`mask:${i}`)}
                  disabled={uploading !== null}
                  title={p.maskUrl ? "更換遮罩" : "上傳遮罩（透明背景 PNG，要上色的範圍不透明）"}
                  className="relative h-8 w-8 shrink-0 overflow-hidden rounded border border-dashed border-ink/25 bg-[repeating-conic-gradient(#eee_0_25%,#fff_0_50%)] bg-[length:8px_8px] text-[9px] text-ink/50 hover:border-brand disabled:opacity-50"
                >
                  {p.maskUrl ? (
                    <Image src={p.maskUrl} alt="" fill unoptimized sizes="32px" className="object-contain" />
                  ) : uploading === `mask:${i}` ? (
                    "⋯"
                  ) : (
                    "遮罩"
                  )}
                </button>
                <label className="flex items-center gap-1 text-[11px] text-ink/50" title="黑色部位要調亮才看得出新顏色，例如 5；淺色部位用 1">
                  調亮
                  <input
                    type="number"
                    min={1}
                    max={MAX_LIFT}
                    step={0.5}
                    value={p.lift}
                    onChange={(e) => patch(i, { lift: Math.min(MAX_LIFT, Math.max(1, Number(e.target.value) || 1)) })}
                    className={`${inputClass} w-16`}
                  />
                </label>
                <button type="button" onClick={() => setParts(parts.filter((_, j) => j !== i))} aria-label={`移除${p.label || "這個部位"}`} className="ml-auto px-1 text-xs text-ink/40 hover:text-red-600">
                  ✕
                </button>
              </div>
              {/* 試色：點色塊看預覽，確認遮罩有對齊 */}
              <div className="flex flex-wrap items-center gap-1">
                <span className="mr-1 text-[11px] text-ink/40">試色</span>
                <button
                  type="button"
                  onClick={() => setTest((t) => ({ ...t, [p.label]: "" }))}
                  className={`rounded-full border px-2 py-0.5 text-[10px] ${!test[p.label] ? "border-brand-navy text-brand-navy" : "border-line text-ink/50"}`}
                >
                  {ORIGINAL_COLOR}
                </button>
                {PALETTES[p.palette].colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    title={c.name}
                    onClick={() => setTest((t) => ({ ...t, [p.label]: c.name }))}
                    className={`h-5 w-5 rounded-full border-2 ${test[p.label] === c.name ? "border-brand-navy" : "border-white ring-1 ring-ink/15"}`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
                {!p.maskUrl && <span className="ml-1 text-[10px] text-ink/40">沒有遮罩的部位，前台只顯示色塊、不會預覽</span>}
              </div>
            </div>
          ))}
          {error && <p className="text-xs text-red-600">{error}</p>}
          {parts.length < MAX_CUSTOM_PARTS && (
            <button
              type="button"
              onClick={() => setParts([...parts, { label: "", palette: "filament", maskUrl: "", lift: 1 }])}
              className="self-start rounded-full border border-brand-navy px-3 py-1 text-xs font-medium text-brand-navy transition-colors hover:bg-brand-navy hover:text-white"
            >
              ＋ 新增換色部位
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
