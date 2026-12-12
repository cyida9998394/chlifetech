import BackLink from "@/components/back-link";
import { requireAdminPage } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { ProductModel } from "@/models/product";
import ManualOrderForm, { type ManualOrderProduct } from "@/components/admin/manual-order-form";
import { PageTitle } from "@/components/admin/ui";
import { taipeiDate } from "@/lib/order-report";
import { getSiteInfo } from "@/lib/site-info";

// 後台：建立人工訂單（親友訂購、門市自取），前台看不到這個功能
export default async function NewManualOrderPage() {
  await requireAdminPage();
  await connectDB();
  const products = await ProductModel.find({}, { name: 1, productNo: 1, price: 1, stock: 1, variants: 1, variantType: 1, status: 1 })
    .sort({ sortOrder: 1, createdAt: -1 })
    .lean();

  const options: ManualOrderProduct[] = products.map((p) => ({
    id: p._id.toString(),
    name: p.name,
    productNo: p.productNo ?? "",
    price: p.price,
    stock: p.stock,
    draft: p.status !== "published",
    variantLabel: p.variantType === "style" ? "款式" : "顏色",
    variants: (p.variants ?? []).map((v) => ({ name: v.name, stock: v.stock })),
  }));

  return (
    <>
      <BackLink href="/admin/orders">回訂單管理</BackLink>
      <div className="mt-4">
        <PageTitle title="新增人工訂單" desc="幫親友建立門市自取的訂單；不需要會員帳號，不收運費，前台看不到這個功能。" />
      </div>
      <ManualOrderForm products={options} today={taipeiDate(new Date())} pickupAddress={(await getSiteInfo()).pickup.address} />
    </>
  );
}
