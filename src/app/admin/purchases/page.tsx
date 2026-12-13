import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { findPurchases, purchaseSuggestions, readPurchaseQuery } from "@/lib/purchases";
import DeletePurchaseButton from "@/components/admin/delete-purchase-button";
import ReceivedToggle from "@/components/admin/received-toggle";
import { taipeiDate } from "@/lib/order-report";
import { EmptyRow, PageTitle, Table, Td } from "@/components/admin/ui";

const fieldClass = "rounded-full border border-line bg-white px-4 py-2 text-sm outline-none focus:border-ink";

// 後台：採購管理（列表、查詢、匯出）
export default async function AdminPurchasesPage({ searchParams }: PageProps<"/admin/purchases">) {
  await requireAdminPage();
  const query = readPurchaseQuery(await searchParams);
  const [purchases, suggestions] = await Promise.all([findPurchases(query), purchaseSuggestions()]);
  const filtering = Boolean(query.q || query.supplier || query.from || query.to || query.status);
  const today = taipeiDate(new Date());
  const pending = purchases.filter((p) => !p.receivedDate);
  const pendingAmount = pending.reduce((sum, p) => sum + p.amount, 0);
  const totalQty = purchases.reduce((sum, p) => sum + p.quantity, 0);
  const totalAmount = purchases.reduce((sum, p) => sum + p.amount, 0);
  const exportQuery = new URLSearchParams(Object.entries(query).filter(([, v]) => v)).toString();

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageTitle title="採購管理" desc="記錄進貨的商品、數量、金額和供應商，可以查詢和匯出報表。" />
        <Link
          href="/admin/purchases/new"
          className="rounded-full bg-brand-navy px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-navy/85"
        >
          ＋ 新增採購
        </Link>
      </div>

      {/* 查詢 */}
      <form className="mb-5 flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-white p-4">
        <label className="flex flex-col gap-1 text-xs text-ink/60">
          關鍵字
          <input name="q" defaultValue={query.q} placeholder="商品、供應商、備註" className={`${fieldClass} w-52`} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-ink/60">
          供應商
          <select name="supplier" defaultValue={query.supplier} className={fieldClass}>
            <option value="">全部供應商</option>
            {suggestions.suppliers.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-ink/60">
          進貨狀態
          <select name="status" defaultValue={query.status} className={fieldClass}>
            <option value="">全部</option>
            <option value="pending">待進貨</option>
            <option value="received">已進貨</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-ink/60">
          日期依據
          <select name="by" defaultValue={query.by} className={fieldClass}>
            <option value="purchase">採購日期</option>
            <option value="received">進貨日期</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-ink/60">
          日期（起）
          <input name="from" type="date" defaultValue={query.from} className={fieldClass} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-ink/60">
          日期（迄）
          <input name="to" type="date" defaultValue={query.to} className={fieldClass} />
        </label>
        <button className="rounded-full bg-ink px-5 py-2 text-sm font-medium text-white hover:bg-ink/85">查詢</button>
        {filtering && (
          <Link href="/admin/purchases" className="self-center pb-2 text-sm text-ink/50 underline underline-offset-4">
            清除
          </Link>
        )}
        <a
          href={`/admin/purchases/export${exportQuery ? `?${exportQuery}` : ""}`}
          className="ml-auto rounded-full border border-brand-navy px-4 py-2 text-sm font-medium text-brand-navy transition-colors hover:bg-brand-navy hover:text-white"
        >
          匯出 CSV
        </a>
      </form>

      {/* 合計 */}
      <dl className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: filtering ? "符合的筆數" : "採購筆數", value: `${purchases.length.toLocaleString()} 筆` },
          { label: "數量合計", value: totalQty.toLocaleString() },
          { label: "金額合計", value: `NT$${totalAmount.toLocaleString()}`, strong: true },
          { label: "待進貨", value: `${pending.length} 筆・NT$${pendingAmount.toLocaleString()}` },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-line bg-white px-5 py-4">
            <dt className="text-xs text-ink/50">{s.label}</dt>
            <dd className={`mt-1 tabular-nums ${s.strong ? "text-xl font-black text-brand-navy" : "text-lg font-bold text-ink"}`}>{s.value}</dd>
          </div>
        ))}
      </dl>

      <Table head={["採購日期", "商品名稱", "供應商", "數量", "單價", "金額", "進貨", "備註", ""]}>
        {purchases.length === 0 && <EmptyRow colSpan={9} text={filtering ? "找不到符合的採購記錄" : "還沒有採購記錄，按右上角「＋ 新增採購」開始記錄"} />}
        {purchases.map((p) => {
          const id = p._id.toString();
          return (
            <tr key={id}>
              <Td className="tabular-nums">{p.purchaseDate}</Td>
              <Td align="left">{p.itemName}</Td>
              <Td>
                <Link href={`/admin/purchases?supplier=${encodeURIComponent(p.supplier)}`} className="hover:underline">
                  {p.supplier}
                </Link>
              </Td>
              <Td className="tabular-nums">{p.quantity.toLocaleString()}</Td>
              <Td className="tabular-nums">NT${p.unitPrice.toLocaleString()}</Td>
              <Td className="tabular-nums font-medium">NT${p.amount.toLocaleString()}</Td>
              <Td>
                <ReceivedToggle id={id} receivedDate={p.receivedDate ?? ""} today={today} />
              </Td>
              <Td align="left">
                <span className="line-clamp-2 max-w-48 text-xs text-ink/60">{p.note || "—"}</span>
              </Td>
              <Td>
                <div className="flex items-center justify-center gap-4">
                  <Link href={`/admin/purchases/${id}`} className="text-sm font-medium text-ink hover:underline">
                    編輯
                  </Link>
                  <DeletePurchaseButton id={id} label={`${p.purchaseDate} ${p.itemName}`} />
                </div>
              </Td>
            </tr>
          );
        })}
      </Table>
      {purchases.length >= 500 && <p className="mt-3 text-xs text-ink/50">最多列出 500 筆，請用日期或關鍵字縮小範圍；匯出 CSV 會包含全部符合的記錄。</p>}
    </>
  );
}
