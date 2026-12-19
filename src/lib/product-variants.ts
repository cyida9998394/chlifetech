import {
  MAX_IMAGE_URL,
  MAX_STOCK,
  MAX_VARIANTS,
  MAX_VARIANT_GALLERY,
  MAX_VARIANT_SIZE,
  MAX_VARIANT_SPECS,
  MAX_VARIANT_WEIGHT,
  MAX_VARIANT_NAME,
  MAX_VARIANT_COLORS,
  isHexColor,
  type VariantColor,
  isValidImageUrl,
} from "@/lib/product-options";
import { MAX_CUSTOM_PARTS, MAX_LIFT, MAX_PART_LABEL, STYLE_COLOR_OPTIONS, isPaletteKey, styleColorHex, type CustomPart } from "@/lib/custom-colors";

type VariantInput = {
  name: string;
  color: string;
  stock: number;
  imageUrl: string;
  gallery: string[];
  size: string;
  weight: string;
  specs: string;
  customBaseUrl: string;
  customParts: CustomPart[];
  colors: VariantColor[];
};

// 一個款式底下的顏色；格式不對回傳錯誤訊息
function readColors(name: string, raw: unknown): { colors: VariantColor[]; error: string | null } {
  if (raw === undefined || raw === null) return { colors: [], error: null };
  if (!Array.isArray(raw)) return { colors: [], error: `「${name}」的顏色格式不正確。` };
  if (raw.length > MAX_VARIANT_COLORS) return { colors: [], error: `「${name}」的顏色最多 ${MAX_VARIANT_COLORS} 種。` };
  const colors: VariantColor[] = [];
  for (const item of raw) {
    const colorName = String(item?.name ?? "").trim();
    // 沒有名稱的空白顏色直接略過
    if (!colorName) continue;
    // 只能選固定的顏色（原色＋線材八色），色票照固定的設定
    const color = styleColorHex(colorName);
    const stock = Number(item?.stock);
    if (!color) return { colors: [], error: `「${name}」的顏色「${colorName}」不在可選的顏色裡。` };
    if (!Number.isInteger(stock) || stock < 0 || stock > MAX_STOCK) {
      return { colors: [], error: `「${name}」的「${colorName}」庫存要是 0 以上的整數。` };
    }
    const imageUrl = String(item?.imageUrl ?? "").trim();
    if (imageUrl && (imageUrl.length > MAX_IMAGE_URL || !isValidImageUrl(imageUrl))) {
      return { colors: [], error: `「${name}」的「${colorName}」照片網址要以 / 或 https:// 開頭。` };
    }
    colors.push({ name: colorName, color: color.toLowerCase(), stock, imageUrl });
  }
  if (new Set(colors.map((c) => c.name)).size !== colors.length) {
    return { colors: [], error: `「${name}」的顏色名稱不能重複。` };
  }
  // 照固定的顏色順序排（原色在最前面）
  const order = (n: string) => STYLE_COLOR_OPTIONS.findIndex((c) => c.name === n);
  colors.sort((a, b) => order(a.name) - order(b.name));
  return { colors, error: null };
}

// 一個款式的換色部位；格式不對回傳錯誤訊息
function readParts(name: string, raw: unknown): { parts: CustomPart[]; error: string | null } {
  if (raw === undefined || raw === null) return { parts: [], error: null };
  if (!Array.isArray(raw)) return { parts: [], error: `「${name}」的換色部位格式不正確。` };
  if (raw.length > MAX_CUSTOM_PARTS) return { parts: [], error: `「${name}」的換色部位最多 ${MAX_CUSTOM_PARTS} 個。` };
  const parts: CustomPart[] = [];
  for (const item of raw) {
    const label = String(item?.label ?? "").trim();
    const maskUrl = String(item?.maskUrl ?? "").trim();
    const lift = Number(item?.lift ?? 1);
    if (!label || label.length > MAX_PART_LABEL) {
      return { parts: [], error: `請輸入「${name}」每個換色部位的名稱（最多 ${MAX_PART_LABEL} 個字）。` };
    }
    if (!isPaletteKey(item?.palette)) return { parts: [], error: `「${name}」的「${label}」請選擇色盤。` };
    if (maskUrl && (maskUrl.length > MAX_IMAGE_URL || !isValidImageUrl(maskUrl))) {
      return { parts: [], error: `「${name}」的「${label}」遮罩網址要以 / 或 https:// 開頭。` };
    }
    if (!Number.isFinite(lift) || lift < 1 || lift > MAX_LIFT) {
      return { parts: [], error: `「${name}」的「${label}」調亮倍數要在 1～${MAX_LIFT} 之間。` };
    }
    parts.push({ label, palette: item.palette, maskUrl, lift: Math.round(lift * 10) / 10 });
  }
  if (new Set(parts.map((p) => p.label)).size !== parts.length) {
    return { parts: [], error: `「${name}」的換色部位名稱不能重複。` };
  }
  return { parts, error: null };
}

// 表單把顏色清單用 JSON 放在一個隱藏欄位裡，這裡逐一檢查
export function readVariants(formData: FormData): { variants: VariantInput[]; error: string | null } {
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("variants") || "[]"));
  } catch {
    return { variants: [], error: "顏色資料格式不正確，請重新整理後再試。" };
  }
  if (!Array.isArray(raw)) return { variants: [], error: "顏色資料格式不正確。" };
  if (raw.length > MAX_VARIANTS) return { variants: [], error: `顏色或款式最多 ${MAX_VARIANTS} 種。` };

  const variants: VariantInput[] = [];
  for (const item of raw) {
    const name = String(item?.name ?? "").trim();
    const color = String(item?.color ?? "");
    const stock = Number(item?.stock);
    const imageUrl = String(item?.imageUrl ?? "").trim();
    const size = String(item?.size ?? "").trim();
    const weight = String(item?.weight ?? "").trim();
    const specs = String(item?.specs ?? "").replace(/\r\n/g, "\n").trim();
    const gallery = Array.isArray(item?.gallery)
      ? item.gallery.map((u: unknown) => String(u ?? "").trim()).filter(Boolean)
      : [];
    if (!name || name.length > MAX_VARIANT_NAME) {
      return { variants: [], error: `請輸入每個顏色或款式的名稱（最多 ${MAX_VARIANT_NAME} 個字）。` };
    }
    if (!isHexColor(color)) return { variants: [], error: `「${name}」的色票不正確。` };
    if (!Number.isInteger(stock) || stock < 0 || stock > MAX_STOCK) {
      return { variants: [], error: `「${name}」的庫存要是 0 以上的整數。` };
    }
    if (imageUrl && (imageUrl.length > MAX_IMAGE_URL || !isValidImageUrl(imageUrl))) {
      return { variants: [], error: `「${name}」的圖片網址要以 / 或 https:// 開頭。` };
    }
    if (gallery.length > MAX_VARIANT_GALLERY) {
      return { variants: [], error: `「${name}」的更多照片最多 ${MAX_VARIANT_GALLERY} 張。` };
    }
    if (gallery.some((url: string) => url.length > MAX_IMAGE_URL || !isValidImageUrl(url))) {
      return { variants: [], error: `「${name}」的照片網址要以 / 或 https:// 開頭。` };
    }
    if (size.length > MAX_VARIANT_SIZE) return { variants: [], error: `「${name}」的尺寸最多 ${MAX_VARIANT_SIZE} 個字。` };
    if (weight.length > MAX_VARIANT_WEIGHT) return { variants: [], error: `「${name}」的淨重最多 ${MAX_VARIANT_WEIGHT} 個字。` };
    if (specs.length > MAX_VARIANT_SPECS) return { variants: [], error: `「${name}」的其他規格最多 ${MAX_VARIANT_SPECS} 個字。` };
    const customBaseUrl = String(item?.customBaseUrl ?? "").trim();
    if (customBaseUrl && (customBaseUrl.length > MAX_IMAGE_URL || !isValidImageUrl(customBaseUrl))) {
      return { variants: [], error: `「${name}」的客製預覽照片網址要以 / 或 https:// 開頭。` };
    }
    const { parts: customParts, error: partsError } = readParts(name, item?.customParts);
    if (partsError) return { variants: [], error: partsError };
    const { colors, error: colorsError } = readColors(name, item?.colors);
    if (colorsError) return { variants: [], error: colorsError };
    // 有分顏色時，款式的庫存就是各顏色的總和
    const total = colors.length > 0 ? colors.reduce((sum, c) => sum + c.stock, 0) : stock;
    variants.push({ name, color: color.toLowerCase(), stock: total, imageUrl, gallery, size, weight, specs, customBaseUrl, customParts, colors });
  }
  if (new Set(variants.map((v) => v.name)).size !== variants.length) {
    return { variants: [], error: "顏色或款式的名稱不能重複。" };
  }
  return { variants, error: null };
}
