import "server-only";

// 使用者目前所在的網址（例如 https://www.chlifetech.com.tw 或 Vercel 預覽網址）
export function requestOrigin(request: Request) {
  const h = request.headers;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return host ? `${proto}://${host}` : new URL(request.url).origin;
}

// 303：讓瀏覽器用 GET 打開下一頁（綠界是用 POST 把使用者送回來的）
export function seeOther(request: Request, path: string) {
  return Response.redirect(new URL(path, requestOrigin(request)), 303);
}
