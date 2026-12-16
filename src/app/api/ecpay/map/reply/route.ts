import { readEcpayForm } from "@/lib/ecpay/form";
import { seeOther } from "@/lib/ecpay/origin";

// 電子地圖選好門市後，綠界讓瀏覽器 POST 回來：把門市資料帶回結帳頁
export async function POST(request: Request) {
  const data = await readEcpayForm(request);
  const id = String(data.CVSStoreID ?? "").trim();
  const name = String(data.CVSStoreName ?? "").trim().slice(0, 40);
  const address = String(data.CVSAddress ?? "").trim().slice(0, 80);
  if (!/^\d{3,9}$/.test(id) || !name) return seeOther(request, "/store-picked?store=error");
  const q = new URLSearchParams({ storeId: id, storeName: name, storeAddress: address, outside: data.CVSOutSide === "1" ? "1" : "0" });
  return seeOther(request, `/store-picked?${q.toString()}`);
}
