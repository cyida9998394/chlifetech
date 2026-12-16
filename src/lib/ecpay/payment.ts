import "server-only";
import { after } from "next/server";
import { connectDB } from "@/lib/db";
import { OrderModel } from "@/models/order";
import { checkMacValue, verifyCheckMac } from "@/lib/ecpay/check-mac";
import {
  browserReturnUrl,
  callbackUrl,
  ecpayDate,
  ecpayUrls,
  isStage,
  newTradeNo,
  parseEcpayDate,
  paymentKeys,
} from "@/lib/ecpay/config";
import { ATM_EXPIRE_DAYS, CVS_CODE_EXPIRE_MINUTES, findPaymentMethod } from "@/lib/order-options";
import { sendPaymentInfoEmail, sendPaymentReceivedEmail } from "@/lib/ecpay/emails";

type OrderForPayment = {
  _id: { toString(): string };
  orderNo: string;
  total: number;
  paymentMethod?: string | null;
  items: { name: string; quantity: number }[];
};

// 商品名稱：綠界用 # 分隔、最多 400 字；去掉 # 避免被拆開
function itemNames(items: OrderForPayment["items"]) {
  const text = items.map((i) => `${i.name.replace(/#/g, "")} x ${i.quantity}`).join("#");
  return text.length > 380 ? `${text.slice(0, 376)}…` : text;
}

// 產生送到綠界付款頁的表單參數（每次都用新的交易編號，並記到訂單上）
export async function buildCheckoutParams(order: OrderForPayment, origin: string) {
  const method = findPaymentMethod(order.paymentMethod);
  if (!method) throw new Error("這筆訂單不是線上付款。");
  const keys = paymentKeys();
  const tradeNo = newTradeNo("P", order.orderNo);

  const params: Record<string, string | number> = {
    MerchantID: keys.merchantId,
    MerchantTradeNo: tradeNo,
    MerchantTradeDate: ecpayDate(),
    PaymentType: "aio",
    TotalAmount: order.total,
    TradeDesc: "CH LIFE TECH 承禾生活科技 訂單",
    ItemName: itemNames(order.items),
    ReturnURL: callbackUrl("/api/ecpay/payment/notify"),
    ChoosePayment: method.ecpay,
    EncryptType: 1,
    NeedExtraPaidInfo: "N",
    CustomField1: order.orderNo,
  };
  if (method.value === "credit") {
    // 刷卡完成後，瀏覽器帶著結果回到我們網站
    params.OrderResultURL = browserReturnUrl(origin, "/api/ecpay/payment/return");
  } else {
    // ATM／超商代碼：取號後回到我們網站顯示帳號或代碼；伺服器另外收取號通知
    params.PaymentInfoURL = callbackUrl("/api/ecpay/payment/info");
    params.ClientRedirectURL = browserReturnUrl(origin, "/api/ecpay/payment/return");
    if (method.value === "atm") params.ExpireDate = ATM_EXPIRE_DAYS;
    else params.StoreExpireDate = CVS_CODE_EXPIRE_MINUTES;
  }
  params.CheckMacValue = checkMacValue(params, keys.hashKey, keys.hashIV, "sha256");

  await connectDB();
  await OrderModel.updateOne({ _id: order._id.toString() }, { $push: { "ecpay.tradeNos": tradeNo } });
  return { action: ecpayUrls().aioCheckout, params };
}

export function verifyPaymentMac(data: Record<string, string>) {
  const keys = paymentKeys();
  return data.MerchantID === keys.merchantId && verifyCheckMac(data, keys.hashKey, keys.hashIV, "sha256");
}

async function findByTradeNo(tradeNo: string) {
  if (!/^[A-Za-z0-9]{1,20}$/.test(tradeNo)) return null;
  await connectDB();
  return OrderModel.findOne({ "ecpay.tradeNos": tradeNo });
}

// 付款結果（綠界伺服器通知 ReturnURL，或信用卡付款後瀏覽器帶回的結果）
// 回傳訂單編號；驗證失敗回傳 null。重複通知不會重複處理
export async function handlePaymentResult(data: Record<string, string>) {
  if (!verifyPaymentMac(data)) return null;
  const order = await findByTradeNo(data.MerchantTradeNo);
  if (!order) return null;
  const orderNo = order.orderNo;
  if (data.RtnCode !== "1") {
    await OrderModel.updateOne({ _id: order._id }, { $set: { "ecpay.lastMessage": String(data.RtnMsg ?? "").slice(0, 200) } });
    return { orderNo, paid: false };
  }
  if (Number(data.TradeAmt) !== order.total) {
    console.error(`綠界付款金額不符：訂單 ${orderNo} 應付 ${order.total}，收到 ${data.TradeAmt}`);
    return { orderNo, paid: false };
  }
  const simulated = data.SimulatePaid === "1";
  // 正式環境的「模擬付款」不是真的付款（綠界不會撥款），不能當作已付款
  if (simulated && !isStage()) return { orderNo, paid: false };
  if (order.paymentStatus === "paid") return { orderNo, paid: true };

  const cancelled = order.status === "cancelled";
  const res = await OrderModel.updateOne(
    { _id: order._id, paymentStatus: { $ne: "paid" } },
    {
      $set: {
        paymentStatus: "paid",
        paidAt: parseEcpayDate(data.PaymentDate) ?? new Date(),
        "ecpay.tradeNo": String(data.TradeNo ?? ""),
        "ecpay.paymentType": String(data.PaymentType ?? ""),
        "ecpay.paymentDate": parseEcpayDate(data.PaymentDate) ?? new Date(),
        "ecpay.simulatePaid": simulated,
        "ecpay.paidAfterCancel": cancelled,
        "ecpay.lastMessage": String(data.RtnMsg ?? "").slice(0, 200),
      },
      $unset: { payExpireAt: 1 },
    },
  );
  if (res.modifiedCount === 1) {
    const id = order._id.toString();
    after(async () => {
      try {
        await sendPaymentReceivedEmail(id);
      } catch (error) {
        console.error(`訂單 ${orderNo} 的付款成功通知信寄送失敗：`, error);
      }
    });
  }
  return { orderNo, paid: true };
}

// ATM／超商代碼取號結果（綠界伺服器通知 PaymentInfoURL，或取號後瀏覽器帶回的資料）
export async function handlePaymentInfo(data: Record<string, string>) {
  if (!verifyPaymentMac(data)) return null;
  const order = await findByTradeNo(data.MerchantTradeNo);
  if (!order) return null;
  const atmOk = data.RtnCode === "2" && data.vAccount;
  const cvsOk = data.RtnCode === "10100073" && data.PaymentNo;
  if (!atmOk && !cvsOk) {
    await OrderModel.updateOne({ _id: order._id }, { $set: { "ecpay.lastMessage": String(data.RtnMsg ?? "").slice(0, 200) } });
    return { orderNo: order.orderNo, issued: false };
  }
  const expireAt = parseEcpayDate(data.ExpireDate);
  const fresh = !order.ecpay?.vAccount && !order.ecpay?.paymentNo;
  await OrderModel.updateOne(
    { _id: order._id },
    {
      $set: {
        "ecpay.tradeNo": String(data.TradeNo ?? ""),
        "ecpay.paymentType": String(data.PaymentType ?? ""),
        "ecpay.bankCode": atmOk ? String(data.BankCode ?? "") : "",
        "ecpay.vAccount": atmOk ? String(data.vAccount ?? "") : "",
        "ecpay.paymentNo": cvsOk ? String(data.PaymentNo ?? "") : "",
        "ecpay.expireAt": expireAt,
        "ecpay.lastMessage": String(data.RtnMsg ?? "").slice(0, 200),
        // 繳費期限過了一小時還沒付款，就自動取消（多留一小時給綠界的延遲通知）
        ...(expireAt && order.paymentStatus !== "paid" ? { payExpireAt: new Date(expireAt.getTime() + 60 * 60 * 1000) } : {}),
      },
    },
  );
  if (fresh) {
    const id = order._id.toString();
    after(async () => {
      try {
        await sendPaymentInfoEmail(id);
      } catch (error) {
        console.error(`訂單 ${order.orderNo} 的繳費資訊通知信寄送失敗：`, error);
      }
    });
  }
  return { orderNo: order.orderNo, issued: true };
}
