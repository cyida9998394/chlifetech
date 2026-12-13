import BackLink from "@/components/back-link";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { UserModel } from "@/models/user";
import DeleteUserButton from "@/components/admin/delete-user-button";
import UserEditForm from "@/components/admin/user-edit-form";
import { PageTitle, formatDate } from "@/components/admin/ui";
import { cvsBrandLabel } from "@/lib/order-options";
import { OrderModel } from "@/models/order";
import OrderCard, { toOrderView } from "@/components/order-card";
import { EMPTY_SPENDING, getSpendingByUser } from "@/lib/member-spending";
import Link from "next/link";

export default async function AdminUserDetailPage({ params }: PageProps<"/admin/users/[id]">) {
  const admin = await requireAdminPage();
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();

  await connectDB();
  const user = await UserModel.findById(id).lean();
  if (!user) notFound();
  const [orders, spendingMap] = await Promise.all([
    OrderModel.find({ userId: id }).sort({ createdAt: -1 }).limit(200).lean(),
    getSpendingByUser([id]),
  ]);
  const spending = spendingMap.get(id) ?? EMPTY_SPENDING;
  const stats = [
    { label: "累計消費", value: `NT$${spending.total.toLocaleString()}`, strong: true },
    { label: "訂單數", value: `${spending.orders} 筆`, strong: false },
    {
      label: "平均客單價",
      value: spending.orders > 0 ? `NT$${Math.round(spending.total / spending.orders).toLocaleString()}` : "—",
      strong: false,
    },
    { label: "最近下單", value: spending.lastOrderAt ? formatDate(spending.lastOrderAt) : "—", strong: false },
  ];

  const isSelf = id === admin.id;

  return (
    <>
      <BackLink href="/admin/users">回會員列表</BackLink>
      <div className="mt-4">
        <PageTitle title={user.nickname ?? user.email} desc={user.email} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="rounded-2xl border border-line bg-white p-6 sm:p-8">
          <UserEditForm
            id={id}
            name={user.name ?? ""}
            nickname={user.nickname ?? ""}
            role={user.role === "admin" ? "admin" : "user"}
            isSelf={isSelf}
          />
        </div>

        <div className="flex flex-col gap-6">
          <dl className="rounded-2xl border border-line bg-white p-6 text-sm">
            {[
              ["Email", user.email],
              ["Email 驗證", user.emailVerifiedAt ? formatDate(user.emailVerifiedAt) : "未驗證"],
              ["手機", user.phone || "—"],
              ["收件人", user.shippingInfo?.recipientName || "—"],
              ["收件電話", user.shippingInfo?.phone || "—"],
              ["宅配地址", user.shippingInfo?.address || "—"],
              [
                "常用超商",
                user.shippingInfo?.cvsBrand
                  ? `${cvsBrandLabel(user.shippingInfo.cvsBrand)} ${user.shippingInfo.cvsStore ?? ""}`
                  : "—",
              ],
              ["加入時間", formatDate(user.createdAt)],
              ["最後更新", formatDate(user.updatedAt)],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 border-b border-line py-2.5 last:border-0">
                <dt className="text-ink/50">{label}</dt>
                <dd className="text-right text-ink">{value}</dd>
              </div>
            ))}
          </dl>

          {!isSelf && (
            <div className="rounded-2xl border border-red-200 bg-white p-6">
              <p className="text-sm font-bold text-ink">刪除會員</p>
              <p className="mt-1 mb-4 text-xs text-ink/50">刪除後這位會員將無法登入，資料無法復原。</p>
              <DeleteUserButton id={id} email={user.email} label="刪除這位會員" redirectTo="/admin/users" />
            </div>
          )}
        </div>
      </div>

      {/* 消費紀錄：統計＋所有訂單（累計消費和訂單數不含已取消） */}
      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-ink">消費紀錄</h3>
            <p className="mt-0.5 text-xs text-ink/50">
              累計消費和訂單數不含已取消的訂單{spending.cancelled > 0 ? `（已取消 ${spending.cancelled} 筆）` : ""}
            </p>
          </div>
          {orders.length > 0 && (
            <Link href={`/admin/orders?q=${encodeURIComponent(user.email)}`} className="text-sm text-brand-navy underline underline-offset-4">
              到訂單管理處理這位會員的訂單 →
            </Link>
          )}
        </div>
        <dl className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((item) => (
            <div key={item.label} className="rounded-2xl border border-line bg-white px-5 py-4">
              <dt className="text-xs text-ink/50">{item.label}</dt>
              <dd className={`mt-1 tabular-nums ${item.strong ? "text-xl font-black text-brand-navy" : "text-lg font-bold text-ink"}`}>
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
        {orders.length === 0 ? (
          <p className="rounded-2xl border border-line bg-white px-6 py-10 text-center text-sm text-ink/40">這位會員還沒有訂單</p>
        ) : (
          <div className="flex flex-col gap-4">
            {orders.map((o) => (
              <OrderCard key={o._id.toString()} order={toOrderView(o)} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
