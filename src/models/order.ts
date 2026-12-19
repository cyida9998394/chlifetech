import { Schema, deleteModel, model, models, type InferSchemaType } from "mongoose";
import { ORDER_STATUSES } from "@/lib/order-options";

// 訂單裡的一項商品：下單當下的名稱、顏色、價格都存下來，之後產品改了也不影響訂單
const orderItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, required: true },
    productNo: { type: String, default: "" },
    name: { type: String, required: true },
    variantName: { type: String, default: "" },
    // 款式底下的顏色；沒有分顏色時是空字串
    colorName: { type: String, default: "" },
    customColor: { type: String, default: "" },
    imageUrl: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    // 這項商品的客製化備註（人工訂單用，例如照片內容、刻字）
    note: { type: String, trim: true, default: "" },
    // 客製配色（顯示用文字，例如「主體：鵝黃／繩子：淺紫」）和每件的加價（已含在 price 裡）
    options: { type: String, default: "" },
    optionsSurcharge: { type: Number, min: 0, default: 0 },
    // 接單製作（人工訂單裡的客製商品）：不扣也不補庫存
    madeToOrder: { type: Boolean, default: false },
  },
  { _id: false },
);

const statusChangeSchema = new Schema(
  {
    status: { type: String, required: true },
    at: { type: Date, default: Date.now },
    by: { type: String },
  },
  { _id: false },
);

// 綠界付款資料（官網訂單）：每次送綠界都換新的交易編號，所以存成清單
const ecpayPaymentSchema = new Schema(
  {
    // 送過綠界的交易編號（MerchantTradeNo），綠界通知時用來找回訂單
    tradeNos: { type: [String], default: [], index: true },
    // 綠界交易編號（TradeNo）、實際付款方式（例如 Credit_CreditCard、ATM_TAISHIN、CVS_CVS）
    tradeNo: { type: String, default: "" },
    paymentType: { type: String, default: "" },
    paymentDate: { type: Date },
    // 綠界後台「模擬付款」（測試用，不是真的付款）
    simulatePaid: { type: Boolean, default: false },
    // ATM 虛擬帳號
    bankCode: { type: String, default: "" },
    vAccount: { type: String, default: "" },
    // 超商代碼
    paymentNo: { type: String, default: "" },
    // ATM／超商代碼的繳費期限
    expireAt: { type: Date },
    // 訂單已取消（逾期）後才收到付款：要到綠界後台退款或改成出貨
    paidAfterCancel: { type: Boolean, default: false },
    lastMessage: { type: String, default: "" },
  },
  { _id: false },
);

// 綠界 7-11 交貨便（C2C）寄件資料
const logisticsSchema = new Schema(
  {
    tradeNo: { type: String, default: "", index: true },
    // 綠界物流編號（AllPayLogisticsID）
    logisticsId: { type: String, default: "", index: true },
    // 交貨便代碼 = 寄件代碼（CVSPaymentNo）＋ 驗證碼（CVSValidationNo）
    cvsPaymentNo: { type: String, default: "" },
    cvsValidationNo: { type: String, default: "" },
    // 最新物流狀態（綠界通知）
    statusCode: { type: String, default: "" },
    statusMessage: { type: String, default: "" },
    statusAt: { type: Date },
    createdAt: { type: Date },
    history: {
      type: [new Schema({ code: String, message: String, at: Date }, { _id: false })],
      default: [],
    },
  },
  { _id: false },
);

// 官網訂單：綠界付款（信用卡、ATM、超商代碼）＋ 7-11 取貨；早期訂單是銀行轉帳、貨到付款
// 人工訂單（後台建立）：到店付款或轉帳，不經過綠界
const orderSchema = new Schema(
  {
    // 訂單流水號（10 碼），例如 2610230001
    orderNo: { type: String, required: true, unique: true },
    // 人工訂單（後台幫親友建立）可以沒有會員帳號和 Email
    userId: { type: Schema.Types.ObjectId, index: true },
    email: { type: String, default: "" },
    // website = 會員在官網下單、manual = 管理者在後台建立的人工訂單
    source: { type: String, enum: ["website", "manual"], default: "website" },
    // 人工訂單可以選擇不扣庫存；取消訂單時只有扣過庫存的才補回去
    stockDeducted: { type: Boolean, default: true },
    // 建立人工訂單的管理者
    createdBy: { type: String },
    // 人工訂單的 LINE ID（選填）
    lineId: { type: String, trim: true, default: "" },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true },
    shippingFee: { type: Number, required: true, default: 0 },
    total: { type: Number, required: true },
    paymentMethod: { type: String, default: "transfer" },
    // 付款狀態：unpaid 待付款、paid 已付款（管理者確認收款後改）
    paymentStatus: { type: String, enum: ["unpaid", "paid"], default: "unpaid" },
    // 會員回報的轉帳帳號末五碼
    transferLast5: { type: String, default: "" },
    paidAt: { type: Date },
    // 綠界付款資料（只有官網的綠界訂單有）
    ecpay: { type: ecpayPaymentSchema },
    // 沒付款的話，這個時間之後自動取消訂單並補回庫存
    payExpireAt: { type: Date, index: true },
    delivery: {
      method: { type: String, enum: ["home", "cvs", "pickup"], required: true },
      recipientName: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      // 宅配用
      address: { type: String, trim: true, default: "" },
      // 超商取貨用
      cvsBrand: { type: String, default: "" },
      cvsStore: { type: String, trim: true, default: "" },
      // 綠界電子地圖選的門市：店號、地址、是否離島
      cvsStoreId: { type: String, default: "" },
      cvsAddress: { type: String, default: "" },
      cvsOutSide: { type: Boolean, default: false },
      // 希望到貨日期 YYYY-MM-DD（選填，實際依物流狀況）
      preferredDate: { type: String, default: "" },
      // 希望到貨時段（只有宅配）：morning 13 點前、afternoon 14～18 點，空字串 = 不指定
      preferredTime: { type: String, default: "" },
    },
    note: { type: String, trim: true, default: "" },
    status: { type: String, enum: ORDER_STATUSES.map((s) => s.value), default: "pending", index: true },
    statusHistory: { type: [statusChangeSchema], default: [] },
    trackingNo: { type: String, trim: true, default: "" },
    // 7-11 交貨便寄件資料
    logistics: { type: logisticsSchema },
  },
  { timestamps: true },
);

export type Order = InferSchemaType<typeof orderSchema>;

if (models.Order) deleteModel("Order");
export const OrderModel = model<Order>("Order", orderSchema);
