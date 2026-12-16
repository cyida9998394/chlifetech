import { expireUnpaidOrders } from "@/lib/order-expiry";

// 每天排程：取消逾期沒付款的訂單並補回庫存（Vercel Cron 會帶 CRON_SECRET）
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const cancelled = await expireUnpaidOrders();
  return Response.json({ ok: true, cancelled });
}
