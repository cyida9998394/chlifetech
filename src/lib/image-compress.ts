import "server-only";
import sharp from "sharp";

// 上傳的圖片先壓縮再存：最長邊超過 2000px 就縮小，轉成 WebP（保留透明背景，遮罩也能用）
// 壓縮後沒有變小、或是 GIF（可能是動圖）就照原檔存
export const MAX_IMAGE_EDGE = 2000;

export async function compressImage(bytes: Uint8Array, contentType: string) {
  if (contentType === "image/gif") return { data: Buffer.from(bytes), contentType };
  try {
    const input = sharp(bytes, { failOn: "none" }).rotate(); // 照片的拍攝方向轉正
    const meta = await input.metadata();
    const tooBig = (meta.width ?? 0) > MAX_IMAGE_EDGE || (meta.height ?? 0) > MAX_IMAGE_EDGE;
    const pipeline = tooBig ? input.resize({ width: MAX_IMAGE_EDGE, height: MAX_IMAGE_EDGE, fit: "inside" }) : input;
    const webp = await pipeline.webp({ quality: 86, alphaQuality: 100, effort: 5 }).toBuffer();
    if (webp.length < bytes.length) return { data: webp, contentType: "image/webp" };
  } catch (error) {
    console.error("圖片壓縮失敗，改存原檔：", error);
  }
  return { data: Buffer.from(bytes), contentType };
}
