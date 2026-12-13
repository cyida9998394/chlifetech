import { isValidObjectId } from "mongoose";
import { notFound } from "next/navigation";
import BackLink from "@/components/back-link";
import { requireAdminPage } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { purchaseSuggestions } from "@/lib/purchases";
import { taipeiDate } from "@/lib/order-report";
import { PurchaseModel } from "@/models/purchase";
import PurchaseForm from "@/components/admin/purchase-form";
import DeletePurchaseButton from "@/components/admin/delete-purchase-button";
import { PageTitle, formatDate } from "@/components/admin/ui";

export default async function EditPurchasePage({ params }: PageProps<"/admin/purchases/[id]">) {
  await requireAdminPage();
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  await connectDB();
  const p = await PurchaseModel.findById(id).lean();
  if (!p) notFound();

  return (
    <>
      <BackLink href="/admin/purchases">回採購管理</BackLink>
      <div className="mt-4">
        <PageTitle
          title="修改採購記錄"
          desc={`由 ${p.createdBy ?? "—"} 於 ${formatDate(p.createdAt)} 建立${p.updatedBy ? `・最後由 ${p.updatedBy} 修改` : ""}`}
        />
      </div>
      <PurchaseForm
        today={taipeiDate(new Date())}
        suggestions={await purchaseSuggestions()}
        initial={{
          id,
          itemName: p.itemName,
          quantity: p.quantity,
          unitPrice: p.unitPrice,
          amount: p.amount,
          purchaseDate: p.purchaseDate,
          receivedDate: p.receivedDate ?? "",
          supplier: p.supplier,
          note: p.note ?? "",
        }}
      />
      <div className="mt-6 max-w-3xl rounded-2xl border border-red-200 bg-white p-6">
        <p className="text-sm font-bold text-ink">刪除採購記錄</p>
        <p className="mt-1 mb-4 text-xs text-ink/50">刪除後無法復原。</p>
        <DeletePurchaseButton id={id} label={`${p.purchaseDate} ${p.itemName}`} redirectTo="/admin/purchases" />
      </div>
    </>
  );
}
