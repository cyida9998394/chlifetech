import type { Metadata } from "next";
import StorePicked from "@/components/account/store-picked";

export const metadata: Metadata = { title: "已選擇門市", robots: { index: false, follow: false } };

// 電子地圖選好門市後到這裡：把門市傳回結帳頁並關閉視窗
export default async function StorePickedPage({ searchParams }: PageProps<"/store-picked">) {
  const p = await searchParams;
  const str = (k: string) => (typeof p[k] === "string" ? (p[k] as string) : "");
  return <StorePicked id={str("storeId")} name={str("storeName")} address={str("storeAddress")} outSide={str("outside") === "1"} error={str("store") === "error"} />;
}
