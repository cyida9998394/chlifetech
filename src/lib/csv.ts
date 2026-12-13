// CSV 匯出共用（訂單報表、採購報表）：Excel 直接開啟、中文不亂碼

// CSV 欄位：有逗號、引號、換行就加引號；開頭是 = + - @ 的文字前面加 '，避免在 Excel 被當成公式執行
export function csvCell(value: string | number) {
  if (typeof value === "number") return String(value);
  let text = value;
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(rows: (string | number)[][]) {
  // 開頭加 BOM，Excel 才會用 UTF-8 讀，中文不會變亂碼
  return "﻿" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

// 下載用的回應：檔名同時給英文（舊瀏覽器）和中文
export function csvResponse(csv: string, asciiName: string, name: string) {
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "no-store",
    },
  });
}
