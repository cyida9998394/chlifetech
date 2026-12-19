import { Schema, deleteModel, model, models, type InferSchemaType } from "mongoose";
import {
  MAX_PRODUCT_DESCRIPTION,
  MAX_PRODUCT_NAME,
  MAX_PRODUCT_SUMMARY,
  PRODUCT_CHANNELS,
  PRODUCT_STATUSES,
  MAX_VARIANT_NAME,
} from "@/lib/product-options";

// 款式底下的顏色
const variantColorSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: MAX_VARIANT_NAME },
    color: { type: String, required: true, match: /^#[0-9a-fA-F]{6}$/ },
    stock: { type: Number, required: true, min: 0, default: 0 },
    imageUrl: { type: String, trim: true, default: "" },
  },
  { _id: false },
);

// 產品的顏色選項
const variantSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: MAX_VARIANT_NAME },
  // 色票，#rrggbb
  color: { type: String, required: true, match: /^#[0-9a-fA-F]{6}$/ },
  // 有分顏色（colors）時是各顏色庫存的總和（存檔時自動計算）
  stock: { type: Number, required: true, min: 0, default: 0 },
  // 款式底下再分顏色（選填），每個顏色各自記庫存
  colors: { type: [variantColorSchema], default: [] },
  imageUrl: { type: String, trim: true, default: "" },
  // 這個顏色／款式的更多照片（封面之外）；選到這款時產品頁照片牆改顯示這些
  gallery: { type: [String], default: [] },
  // 規格（選填），產品頁選到這款時顯示
  size: { type: String, trim: true, default: "" },
  weight: { type: String, trim: true, default: "" },
  specs: { type: String, trim: true, default: "" },
  // 客製配色：這個款式可以換色的部位（遮罩要對齊 customBaseUrl 這張照片）
  customBaseUrl: { type: String, trim: true, default: "" },
  customParts: {
    type: [
      new Schema(
        {
          label: { type: String, required: true, trim: true },
          palette: { type: String, enum: ["filament", "cord"], required: true },
          maskUrl: { type: String, trim: true, default: "" },
          lift: { type: Number, min: 1, max: 12, default: 1 },
        },
        { _id: false },
      ),
    ],
    default: [],
  },
});

// 產品上架管理：後台新增、編輯，狀態是「上架中」的才會出現在首頁
const productSchema = new Schema(
  {
    // 自動編號：建立日期＋當天流水號，例如 20261023001（顯示時前面加 #），建立後不會再變
    productNo: { type: String, unique: true, sparse: true },
    name: { type: String, required: true, trim: true, maxlength: MAX_PRODUCT_NAME },
    // 首頁卡片上的一句話介紹
    summary: { type: String, trim: true, maxlength: MAX_PRODUCT_SUMMARY, default: "" },
    description: { type: String, trim: true, maxlength: MAX_PRODUCT_DESCRIPTION, default: "" },
    tags: { type: [String], default: [] },
    // 新台幣，整數
    price: { type: Number, required: true, min: 0 },
    // 原價（選填），比售價高時產品頁會顯示「特價商品」
    originalPrice: { type: Number, min: 0, default: 0 },
    // 有分顏色時是各顏色庫存的總和（存檔時自動計算）
    stock: { type: Number, required: true, min: 0, default: 0 },
    variants: { type: [variantSchema], default: [] },
    // 選項是「顏色」（色票）還是「款式」（名稱＋照片，例如不同造型）
    variantType: { type: String, enum: ["color", "style"], default: "color" },
    // 客製配色：開啟後，有設定換色部位的款式會在產品頁顯示選色；雙色加價（新台幣，0 = 不加價）
    colorCustom: {
      enabled: { type: Boolean, default: false },
      twoToneSurcharge: { type: Number, min: 0, default: 0 },
      // 開放客製款下單：關閉時客人還是可以配色看效果，但不能加入購物車（例如金流還沒接好）
      orderable: { type: Boolean, default: false },
    },
    // 後台勾選「較長備貨」：產品頁名稱旁邊會顯示提醒標籤（不影響下單）
    longLeadTime: { type: Boolean, default: false },
    // 客製化顏色預覽：前台讓使用者自己選顏色，畫面即時換色
    customizer: {
      enabled: { type: Boolean, default: false },
      baseImageUrl: { type: String, trim: true, default: "" },
      maskImageUrl: { type: String, trim: true, default: "" },
    },
    imageUrl: { type: String, trim: true, default: "" },
    // 產品頁左邊照片牆的更多照片（主圖之外）
    gallery: { type: [String], default: [] },
    status: { type: String, enum: PRODUCT_STATUSES.map((s) => s.value), default: "draft", index: true },
    // 販售通路，至少一個；官網＋上架中才會顯示在首頁
    channels: { type: [{ type: String, enum: PRODUCT_CHANNELS.map((c) => c.value) }], default: undefined },
    shopeeUrl: { type: String, trim: true, default: "" },
    // 購買方式：website = 官網加入購物車、shopee = 按鈕直接連到蝦皮
    purchaseMode: { type: String, enum: ["website", "shopee"], default: "website" },
    // 數字小的排前面
    sortOrder: { type: Number, default: 0 },
    publishedAt: { type: Date },
    updatedBy: { type: String },
  },
  { timestamps: true },
);

export type Product = InferSchemaType<typeof productSchema>;

if (models.Product) deleteModel("Product");
export const ProductModel = model<Product>("Product", productSchema);
