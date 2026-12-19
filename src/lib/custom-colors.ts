// 客製配色：每個款式可以設定幾個「換色部位」，客人從色盤選顏色
// 前台、後台、伺服器共用；顏色名稱會存進購物車和訂單，所以改名前要注意舊訂單

export const PALETTES = {
  // 3D 列印線材（外殼、邊框、按鈕）
  filament: {
    label: "線材顏色",
    // 可以選「原色」（維持照片上的顏色）
    allowOriginal: true,
    colors: [
      { name: "透明藍", hex: "#7fb0e0" },
      { name: "透明紫", hex: "#9a80cf" },
      { name: "夜光藍", hex: "#9fdde0" },
      { name: "水藍（蒂芬尼藍）", hex: "#81d8d0" },
      { name: "鵝黃", hex: "#f1e3a0" },
      { name: "大理石白", hex: "#e9e8e4" },
      { name: "黑色", hex: "#2b2b2b" },
      { name: "薄荷綠", hex: "#b6d99c" },
    ],
  },
  // 鑰匙圈繩子（色碼取自五色繩子照片）
  cord: {
    label: "繩子顏色",
    // 繩子沒有原色：客製配色時一定要選一個顏色
    allowOriginal: false,
    colors: [
      { name: "淺紫", hex: "#bd9ce0" },
      { name: "天空藍", hex: "#82d3f6" },
      { name: "薄荷綠", hex: "#93f5b7" },
      { name: "螢光黃", hex: "#e8f93d" },
      { name: "奶油黃", hex: "#fde97a" },
    ],
  },
} as const;

// 色盤的實物照片：客製配色頁選到這個色盤的部位時，大圖換成這張，框出選中的顏色
// regions：每個顏色在照片裡的位置（大圖是正方形、照片用 object-cover 置中裁切後的百分比）
export const PALETTE_PHOTOS: Partial<
  Record<PaletteKey, { src: string; alt: string; top: number; height: number; regions: Record<string, { left: number; width: number }> }>
> = {
  cord: {
    src: "/custom/cord-colors.webp",
    alt: "五色繩子：淺紫、天空藍、薄荷綠、螢光黃、奶油黃",
    top: 10,
    height: 82,
    regions: {
      淺紫: { left: 6.9, width: 17.2 },
      天空藍: { left: 24.4, width: 17.2 },
      薄荷綠: { left: 42.0, width: 17.2 },
      螢光黃: { left: 59.5, width: 17.2 },
      奶油黃: { left: 77.0, width: 17.2 },
    },
  },
};

export type PaletteKey = keyof typeof PALETTES;
export const PALETTE_KEYS = Object.keys(PALETTES) as PaletteKey[];

export function isPaletteKey(value: unknown): value is PaletteKey {
  return typeof value === "string" && value in PALETTES;
}

// 每個換色部位：名稱、用哪個色盤、遮罩（對齊款式照片的透明背景 PNG，要上色的範圍不透明）
// lift：上色前把底圖調亮的倍數（黑色部位要調很亮才看得出新顏色），1 = 不調
export type CustomPart = { label: string; palette: PaletteKey; maskUrl: string; lift: number };

export const MAX_CUSTOM_PARTS = 6;
export const MAX_PART_LABEL = 12;
export const MAX_LIFT = 12;

// 客製款接單後大約幾個工作天完成（產品頁和客製配色頁的說明共用）
export const CUSTOM_LEAD_DAYS = 14;

// 「原色」= 不換色，維持照片上的顏色
export const ORIGINAL_COLOR = "原色";

// 款式底下可以分的現貨顏色：原色＋線材的八色（後台只能從這裡勾選）
// 原色的色票只是後台和資料用，前台顯示成「原色」文字
export const STYLE_COLOR_OPTIONS: readonly { name: string; hex: string }[] = [
  { name: ORIGINAL_COLOR, hex: "#e8e2d4" },
  ...PALETTES.filament.colors,
];

export function styleColorHex(name: string) {
  return STYLE_COLOR_OPTIONS.find((c) => c.name === name)?.hex ?? null;
}

export type CustomSelection = { part: string; color: string };

export function colorHex(palette: PaletteKey, name: string) {
  return PALETTES[palette].colors.find((c) => c.name === name)?.hex ?? "";
}

// 客人的選擇（部位名稱 → 顏色名稱；空字串或「原色」= 不換）→ 照部位順序排好、只留有換色的部位
// 顏色不在色盤裡就回傳錯誤
export function normalizeSelections(
  parts: CustomPart[],
  input: Record<string, string> | null | undefined,
): { selections: CustomSelection[]; error: string | null } {
  const selections: CustomSelection[] = [];
  for (const part of parts) {
    const color = String(input?.[part.label] ?? "").trim();
    if (!color || color === ORIGINAL_COLOR) continue;
    if (!colorHex(part.palette, color)) return { selections: [], error: `「${part.label}」沒有「${color}」這個顏色。` };
    selections.push({ part: part.label, color });
  }
  // 有客製配色時，沒有「原色」可選的部位（例如繩子）一定要選顏色；完全沒選 = 原色現貨，不用選
  if (selections.length > 0) {
    const missing = parts.find((p) => !PALETTES[p.palette].allowOriginal && !selections.some((s) => s.part === p.label));
    if (missing) return { selections: [], error: `請選擇${missing.label}顏色。` };
  }
  const known = new Set(parts.map((p) => p.label));
  for (const key of Object.keys(input ?? {})) {
    if (!known.has(key)) return { selections: [], error: `沒有「${key}」這個換色部位。` };
  }
  return { selections, error: null };
}

// 存進購物車的字串（同樣的配色一定得到同樣的字串，才能合併數量）
export function selectionsKey(selections: CustomSelection[]) {
  return selections.length === 0 ? "" : JSON.stringify(selections.map((s) => [s.part, s.color]));
}

export function parseSelectionsKey(key: string | null | undefined): CustomSelection[] {
  if (!key) return [];
  try {
    const raw = JSON.parse(key);
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((r) => Array.isArray(r) && typeof r[0] === "string" && typeof r[1] === "string")
      .map((r) => ({ part: r[0], color: r[1] }));
  } catch {
    return [];
  }
}

// 顯示用：「主體：鵝黃／螢幕邊框：黑色／繩子：淺紫」
export function selectionsLabel(selections: CustomSelection[]) {
  return selections.map((s) => `${s.part}：${s.color}`).join("／");
}

// 雙色加價：這個款式有兩個以上的線材部位、客人至少換了一個，而且最後的顏色不是全部一樣（原色也算一種顏色）
export function isTwoTone(parts: CustomPart[], selections: CustomSelection[]) {
  const filamentParts = parts.filter((p) => p.palette === "filament");
  if (filamentParts.length < 2) return false;
  const chosen = new Map(selections.map((s) => [s.part, s.color]));
  if (!filamentParts.some((p) => chosen.has(p.label))) return false;
  const finalColors = new Set(filamentParts.map((p) => chosen.get(p.label) ?? ORIGINAL_COLOR));
  return finalColors.size > 1;
}

export function surchargeOf(parts: CustomPart[], selections: CustomSelection[], twoToneSurcharge: number) {
  return twoToneSurcharge > 0 && isTwoTone(parts, selections) ? twoToneSurcharge : 0;
}

// 上色前底圖的濾鏡：轉灰階、調亮；深色部位（調亮 3 倍以上）再稍微模糊、降低對比、把暗部往上提，
// 表面細紋理才不會變成一顆顆黑點，側面陰影也會是「比較暗的同一個顏色」而不是全黑
export function liftFilter(lift: number) {
  return lift >= 3
    ? `grayscale(1) brightness(${lift}) blur(1px) contrast(0.5)`
    : `grayscale(1) brightness(${lift})`;
}
