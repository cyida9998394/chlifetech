import "server-only";
import type { ProductViewData } from "@/components/product-view";
import { channelsOf } from "@/lib/product-options";
import { hasRichContent, plainTextToHtml, sanitizeRichText } from "@/lib/rich-text";
import type { getPublicProduct } from "@/lib/public-products";

type PublicProduct = NonNullable<Awaited<ReturnType<typeof getPublicProduct>>>;

// 資料庫的產品 → 產品頁（和客製配色頁）用的資料
export function toProductViewData(product: PublicProduct): ProductViewData {
  // 客製化顏色預覽要開啟，而且底圖和遮罩都有上傳才顯示
  const c = product.customizer;
  const customizer =
    c?.enabled && c.baseImageUrl && c.maskImageUrl ? { baseUrl: c.baseImageUrl, maskUrl: c.maskImageUrl } : null;
  const shopeeUrl = channelsOf(product).includes("shopee") && product.shopeeUrl ? product.shopeeUrl : null;
  // 存檔時已經清過，顯示前再清一次多一層保險
  const article = hasRichContent(product.description) ? sanitizeRichText(plainTextToHtml(product.description ?? "")) : "";

  return {
    id: product._id.toString(),
    productNo: product.productNo ?? "",
    name: product.name,
    summary: product.summary ?? "",
    tags: product.tags ?? [],
    price: product.price,
    originalPrice: product.originalPrice ?? 0,
    gallery: product.gallery ?? [],
    stock: product.stock,
    imageUrl: product.imageUrl ?? "",
    variants: (product.variants ?? []).map((v) => ({
      name: v.name,
      color: v.color,
      stock: v.stock,
      imageUrl: v.imageUrl ?? "",
      gallery: v.gallery ?? [],
      size: v.size ?? "",
      weight: v.weight ?? "",
      specs: v.specs ?? "",
      customBaseUrl: v.customBaseUrl ?? "",
      customParts: (v.customParts ?? []).map((part) => ({
        label: part.label,
        palette: part.palette === "cord" ? ("cord" as const) : ("filament" as const),
        maskUrl: part.maskUrl ?? "",
        lift: part.lift ?? 1,
      })),
      colors: (v.colors ?? []).map((c) => ({ name: c.name, color: c.color, stock: c.stock, imageUrl: c.imageUrl ?? "" })),
    })),
    colorCustom: product.colorCustom?.enabled
      ? { twoToneSurcharge: product.colorCustom.twoToneSurcharge ?? 0, orderable: product.colorCustom.orderable ?? false }
      : null,
    variantType: product.variantType === "style" ? "style" : "color",
    longLeadTime: product.longLeadTime ?? false,
    customizer,
    shopeeUrl,
    purchaseMode: product.purchaseMode === "shopee" ? "shopee" : "website",
    articleHtml: article,
  };
}
