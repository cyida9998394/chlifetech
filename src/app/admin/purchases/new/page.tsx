import BackLink from "@/components/back-link";
import { requireAdminPage } from "@/lib/auth";
import { purchaseSuggestions } from "@/lib/purchases";
import { taipeiDate } from "@/lib/order-report";
import PurchaseForm from "@/components/admin/purchase-form";
import { PageTitle } from "@/components/admin/ui";

export default async function NewPurchasePage() {
  await requireAdminPage();
  return (
    <>
      <BackLink href="/admin/purchases">回採購管理</BackLink>
      <div className="mt-4">
        <PageTitle title="新增採購" desc="記錄這次進貨的商品、數量、金額和供應商。" />
      </div>
      <PurchaseForm today={taipeiDate(new Date())} suggestions={await purchaseSuggestions()} />
    </>
  );
}
