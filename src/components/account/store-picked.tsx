"use client";

import { useEffect } from "react";

// 在電子地圖的視窗裡：把選好的門市傳給原本的結帳頁，然後關閉視窗
// 沒有原本的頁面（地圖是在同一頁打開的）就帶著門市回結帳頁
export default function StorePicked({ id, name, address, outSide, error }: { id: string; name: string; address: string; outSide: boolean; error: boolean }) {
  useEffect(() => {
    const opener = window.opener as Window | null;
    if (opener && !opener.closed && !error) {
      opener.postMessage({ type: "ecpay-store", store: { id, name, address, outSide } }, window.location.origin);
      window.close();
      return;
    }
    const q = error ? "store=error" : new URLSearchParams({ storeId: id, storeName: name, storeAddress: address, outside: outSide ? "1" : "0" }).toString();
    window.location.replace(`/account/checkout?${q}`);
  }, [id, name, address, outSide, error]);

  return (
    <div className="flex min-h-[50vh] items-center justify-center px-6 text-center text-sm text-ink/70">
      {error ? "選擇門市失敗，正在回到結帳頁⋯" : `已選擇 7-ELEVEN ${name}門市，正在回到結帳頁⋯`}
    </div>
  );
}
