import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { requireUserPage } from "@/lib/auth";
import { getCartLines } from "@/lib/cart";
import { getShippingSettings } from "@/lib/shipping";
import { shopClosedMessage } from "@/lib/shop-status";
import { UserModel } from "@/models/user";
import CheckoutForm, { type PickedStore } from "@/components/account/checkout-form";
import BackLink from "@/components/back-link";
import { PageTitle } from "@/components/admin/ui";

// 從電子地圖選回來的門市（彈出視窗被擋、改在同一頁打開地圖時，門市資料會放在網址上）
function storeFromQuery(params: Record<string, string | string[] | undefined>): PickedStore | null {
  const str = (k: string) => (typeof params[k] === "string" ? (params[k] as string).trim() : "");
  const id = str("storeId");
  const name = str("storeName").slice(0, 40);
  if (!/^\d{5,7}$/.test(id) || !name) return null;
  return { id, name, address: str("storeAddress").slice(0, 80), outSide: str("outside") === "1" };
}

export default async function CheckoutPage({ searchParams }: PageProps<"/account/checkout">) {
  const me = await requireUserPage();
  if (me.role === "admin") redirect("/account");
  // 官網購物還沒開放：回購物車（那裡會顯示提示）
  if (await shopClosedMessage()) redirect("/account/cart");
  const lines = await getCartLines(me.id);
  // 購物車是空的或有商品不能買，回購物車處理
  if (lines.length === 0 || lines.some((l) => l.available < l.quantity)) redirect("/account/cart");

  const params = await searchParams;
  await connectDB();
  const user = await UserModel.findById(me.id, { name: 1, shippingInfo: 1 }).lean();
  const info = user?.shippingInfo;
  const shipping = await getShippingSettings();
  // 上次用過的 7-11 門市（要有店號才算，舊資料只有門市名稱的不帶入）
  const savedStore: PickedStore | null =
    info?.cvsBrand === "711" && info.cvsStoreId && info.cvsStore
      ? { id: info.cvsStoreId, name: info.cvsStore, address: info.cvsAddress ?? "", outSide: false }
      : null;

  return (
    <>
      <div className="mb-4">
        <BackLink href="/account/cart">回購物車</BackLink>
      </div>
      <PageTitle title="結帳" desc="選擇 7-11 取貨門市和付款方式，確認後前往綠界付款。" />
      <CheckoutForm
        lines={lines}
        shipping={shipping}
        saved={{ recipientName: info?.recipientName || user?.name || "", phone: info?.phone ?? "" }}
        initialStore={storeFromQuery(params) ?? savedStore}
        storeError={params.store === "error"}
      />
    </>
  );
}
