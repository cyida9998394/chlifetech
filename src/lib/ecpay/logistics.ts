import "server-only";
import { connectDB } from "@/lib/db";
import { OrderModel } from "@/models/order";
import { checkMacValue, verifyCheckMac } from "@/lib/ecpay/check-mac";
import { browserReturnUrl, callbackUrl, ecpayDate, ecpayDisabledReason, ecpayUrls, logisticsKeys, newTradeNo, parseEcpayDate, sender } from "@/lib/ecpay/config";

// 7-11 交貨便（C2C）
const SUB_TYPE = "UNIMARTC2C";

// 電子地圖：選好門市後，綠界讓瀏覽器 POST 回 /api/ecpay/map/reply
export function mapParams(origin: string, mobile: boolean) {
  return {
    action: ecpayUrls().map,
    params: {
      MerchantID: logisticsKeys().merchantId,
      LogisticsType: "CVS",
      LogisticsSubType: SUB_TYPE,
      IsCollection: "N",
      ServerReplyURL: browserReturnUrl(origin, "/api/ecpay/map/reply"),
      Device: mobile ? 1 : 0,
    },
  };
}

// 解析綠界回傳的「1|key=value&key=value」
function parseReply(text: string) {
  const [status, rest = ""] = text.split("|", 2);
  const data: Record<string, string> = {};
  for (const pair of rest.split("&")) {
    const i = pair.indexOf("=");
    if (i > 0) data[pair.slice(0, i).trim()] = pair.slice(i + 1).trim();
  }
  return { ok: status.trim() === "1", data, raw: rest.trim() };
}

// 建立 7-11 交貨便寄件單（後台按鈕）：只有已付款、7-11 取貨、還沒建立過的官網訂單
export async function createShipment(orderId: string) {
  const disabled = ecpayDisabledReason();
  if (disabled) return { ok: false as const, message: disabled };
  await connectDB();
  const order = await OrderModel.findById(orderId);
  if (!order) return { ok: false as const, message: "找不到這筆訂單。" };
  if (order.status === "cancelled") return { ok: false as const, message: "已取消的訂單不能寄件。" };
  if (order.paymentStatus !== "paid") return { ok: false as const, message: "訂單還沒付款，不能建立寄件單。" };
  if (order.delivery?.method !== "cvs" || !order.delivery.cvsStoreId) {
    return { ok: false as const, message: "這筆訂單不是 7-11 取貨（沒有門市店號），請自行安排寄送。" };
  }
  if (order.logistics?.logisticsId) return { ok: false as const, message: "這筆訂單已經建立過寄件單了。" };
  if (order.total < 1 || order.total > 20000) return { ok: false as const, message: "交貨便的商品金額要在 1～20,000 元之間。" };

  const s = sender();
  if (!s.name || !s.phone) return { ok: false as const, message: "還沒設定寄件人姓名和手機（ECPAY_SENDER_NAME／ECPAY_SENDER_PHONE）。" };
  const receiverPhone = order.delivery.phone.replace(/[\s-]/g, "");

  const keys = logisticsKeys();
  const tradeNo = newTradeNo("L", order.orderNo);
  const params: Record<string, string | number> = {
    MerchantID: keys.merchantId,
    MerchantTradeNo: tradeNo,
    MerchantTradeDate: ecpayDate(),
    LogisticsType: "CVS",
    LogisticsSubType: SUB_TYPE,
    GoodsAmount: order.total,
    IsCollection: "N",
    GoodsName: "承禾生活科技商品",
    SenderName: s.name,
    SenderCellPhone: s.phone,
    ReceiverName: order.delivery.recipientName,
    ReceiverCellPhone: receiverPhone,
    ReceiverStoreID: order.delivery.cvsStoreId,
    ServerReplyURL: callbackUrl("/api/ecpay/logistics/notify"),
  };
  params.CheckMacValue = checkMacValue(params, keys.hashKey, keys.hashIV, "md5");

  let text = "";
  try {
    const res = await fetch(ecpayUrls().createShipment, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString(),
      cache: "no-store",
    });
    text = await res.text();
  } catch (error) {
    console.error("建立綠界寄件單失敗：", error);
    return { ok: false as const, message: "連不上綠界，請稍後再試。" };
  }
  const reply = parseReply(text);
  if (!reply.ok || !reply.data.AllPayLogisticsID) {
    return { ok: false as const, message: `綠界回覆：${(reply.raw || text).slice(0, 120)}` };
  }

  const now = new Date();
  await OrderModel.updateOne(
    { _id: order._id },
    {
      $set: {
        logistics: {
          tradeNo,
          logisticsId: reply.data.AllPayLogisticsID,
          cvsPaymentNo: reply.data.CVSPaymentNo ?? "",
          cvsValidationNo: reply.data.CVSValidationNo ?? "",
          statusCode: reply.data.RtnCode ?? "",
          statusMessage: reply.data.RtnMsg ?? "寄件單已建立",
          statusAt: now,
          createdAt: now,
          history: [{ code: reply.data.RtnCode ?? "", message: reply.data.RtnMsg ?? "寄件單已建立", at: now }],
        },
        // 物流單號欄位顯示交貨便代碼，會員也看得到
        trackingNo: `${reply.data.CVSPaymentNo ?? ""}${reply.data.CVSValidationNo ?? ""}`,
      },
    },
  );
  return { ok: true as const, message: "已建立 7-11 寄件單，請列印託運單後到 7-11 寄件。" };
}

// 列印託運單的表單參數（後台）
export async function printParams(orderId: string) {
  await connectDB();
  const order = await OrderModel.findById(orderId, { logistics: 1 }).lean();
  const l = order?.logistics;
  if (!l?.logisticsId) return null;
  const keys = logisticsKeys();
  const params: Record<string, string | number> = {
    MerchantID: keys.merchantId,
    AllPayLogisticsID: l.logisticsId,
    CVSPaymentNo: l.cvsPaymentNo ?? "",
    CVSValidationNo: l.cvsValidationNo ?? "",
  };
  params.CheckMacValue = checkMacValue(params, keys.hashKey, keys.hashIV, "md5");
  return { action: ecpayUrls().printC2C, params };
}

// 物流狀態通知（綠界伺服器通知）
export async function handleLogisticsNotify(data: Record<string, string>) {
  const keys = logisticsKeys();
  if (data.MerchantID !== keys.merchantId || !verifyCheckMac(data, keys.hashKey, keys.hashIV, "md5")) return false;
  const id = String(data.AllPayLogisticsID ?? "");
  const tradeNo = String(data.MerchantTradeNo ?? "");
  if (!id && !tradeNo) return false;
  await connectDB();
  const at = parseEcpayDate(data.UpdateStatusDate) ?? new Date();
  const code = String(data.RtnCode ?? "");
  const message = String(data.RtnMsg ?? "").slice(0, 120);
  const res = await OrderModel.updateOne(
    { $or: [...(id ? [{ "logistics.logisticsId": id }] : []), ...(tradeNo ? [{ "logistics.tradeNo": tradeNo }] : [])] },
    {
      $set: { "logistics.statusCode": code, "logistics.statusMessage": message, "logistics.statusAt": at },
      $push: { "logistics.history": { code, message, at } },
    },
  );
  return res.matchedCount > 0;
}
