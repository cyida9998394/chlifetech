import "server-only";
import { cache } from "react";
import { connectDB } from "@/lib/db";
import { SettingModel } from "@/models/setting";

// 官網購物開關：關閉時不能加入購物車、不能結帳，按鈕顯示提示文字（例如付款功能還在建置）
// 還沒設定過 = 關閉
export const SHOP_STATUS_KEY = "shop";
export const DEFAULT_CLOSED_MESSAGE = "付款功能建置中，敬請見諒";
export const MAX_CLOSED_MESSAGE = 40;

export type ShopStatus = { open: boolean; closedMessage: string };

export const getShopStatus = cache(async (): Promise<ShopStatus> => {
  await connectDB();
  const row = await SettingModel.findOne({ key: SHOP_STATUS_KEY }).lean();
  const v = (row?.value ?? {}) as Partial<ShopStatus>;
  const message = typeof v.closedMessage === "string" && v.closedMessage.trim() ? v.closedMessage.trim() : DEFAULT_CLOSED_MESSAGE;
  return { open: v.open === true, closedMessage: message };
});

// 關閉時回傳要顯示的文字，開放時回傳 null
export async function shopClosedMessage() {
  const status = await getShopStatus();
  return status.open ? null : status.closedMessage;
}
