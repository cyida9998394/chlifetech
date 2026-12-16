import "server-only";

function escapeAttr(text: string) {
  return text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// 綠界的付款頁、電子地圖、列印託運單都要用「表單 POST」跳轉（不能用 iframe）
// 回傳一個會自動送出的 HTML 頁面；沒開 JavaScript 時會顯示按鈕讓使用者自己按
export function autoPostPage(action: string, params: Record<string, string | number>, message = "正在前往綠界⋯") {
  const inputs = Object.entries(params)
    .map(([k, v]) => `<input type="hidden" name="${escapeAttr(k)}" value="${escapeAttr(String(v))}">`)
    .join("");
  const html = `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escapeAttr(message)}</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,"PingFang TC","Microsoft JhengHei",sans-serif;background:#faf8f4;color:#1c2331}p{font-size:15px}button{margin-top:12px;padding:10px 22px;border:0;border-radius:999px;background:#1f3a63;color:#fff;font-size:14px}</style>
</head><body><form id="f" method="post" action="${escapeAttr(action)}">${inputs}<p>${escapeAttr(message)}</p><noscript><button type="submit">繼續</button></noscript></form>
<script>document.getElementById("f").submit()</script></body></html>`;
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}

// 綠界的伺服器通知，處理完要回純文字「1|OK」
export function ecpayOk() {
  return new Response("1|OK", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

export function ecpayError(message = "0|Error") {
  return new Response(message, { status: 400, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

// 讀綠界 POST 過來的表單（application/x-www-form-urlencoded）成一般物件
export async function readEcpayForm(request: Request): Promise<Record<string, string>> {
  const form = await request.formData().catch(() => null);
  const out: Record<string, string> = {};
  if (!form) return out;
  for (const [k, v] of form.entries()) if (typeof v === "string") out[k] = v;
  return out;
}
