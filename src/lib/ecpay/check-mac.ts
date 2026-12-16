import { createHash } from "node:crypto";

// 綠界檢查碼（CheckMacValue）
// 依官方文件：參數依名稱 A→Z 排序（不分大小寫）→ 前後加 HashKey / HashIV → URL encode（.NET 規則）
// → 轉小寫 → 金流用 SHA256、物流用 MD5 → 轉大寫
// .NET 規則：空白變「+」，- _ . ! * ( ) 不編碼，~ 編成 %7e，其他（含中文）照 UTF-8 百分比編碼
export function ecpayUrlEncode(text: string) {
  return encodeURIComponent(text)
    .replace(/%20/g, "+")
    .replace(/~/g, "%7e")
    .replace(/'/g, "%27");
}

export type MacAlgorithm = "sha256" | "md5";

export function checkMacValue(
  params: Record<string, string | number>,
  hashKey: string,
  hashIV: string,
  algorithm: MacAlgorithm,
) {
  const query = Object.keys(params)
    .filter((k) => k !== "CheckMacValue")
    .sort((a, b) => {
      const x = a.toLowerCase();
      const y = b.toLowerCase();
      return x < y ? -1 : x > y ? 1 : 0;
    })
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  const raw = `HashKey=${hashKey}&${query}&HashIV=${hashIV}`;
  const encoded = ecpayUrlEncode(raw).toLowerCase();
  return createHash(algorithm).update(encoded, "utf8").digest("hex").toUpperCase();
}

// 驗證綠界送來的資料：檢查碼對不上就是偽造或被竄改
export function verifyCheckMac(
  params: Record<string, string>,
  hashKey: string,
  hashIV: string,
  algorithm: MacAlgorithm,
) {
  const given = String(params.CheckMacValue ?? "").toUpperCase();
  if (!given) return false;
  const expected = checkMacValue(params, hashKey, hashIV, algorithm);
  // 長度相同才比對，避免時間差攻擊
  if (given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < given.length; i++) diff |= given.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}
