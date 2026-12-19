import Image from "next/image";
import { formatDate } from "@/components/admin/ui";
import { specLabel } from "@/lib/product-options";
import { cvsBrandLabel, orderStatusLabel, paymentMethodLabel, paymentStatusLabel, preferredTimeLabel } from "@/lib/order-options";

export type OrderView = {
  id: string;
  orderNo: string;
  createdAt: Date | string;
  status: string;
  items: {
    productNo: string;
    name: string;
    variantName: string;
    customColor: string;
    imageUrl: string;
    price: number;
    quantity: number;
    // 客製化備註
    note: string;
    // 客製配色（顯示文字）
    options: string;
  }[];
  subtotal: number;
  shippingFee: number;
  total: number;
  delivery: {
    method: string;
    recipientName: string;
    phone: string;
    address: string;
    cvsBrand: string;
    cvsStore: string;
    // 綠界電子地圖選的門市店號、地址
    cvsStoreId: string;
    cvsAddress: string;
    // 希望到貨日期、時段（選填）
    preferredDate: string;
    preferredTime: string;
  };
  note: string;
  trackingNo: string;
  // transfer 銀行轉帳、store 到店付款、cod 舊的貨到付款
  paymentMethod: string;
  paymentStatus: "unpaid" | "paid";
  transferLast5: string;
  // 人工訂單的 LINE ID
  lineId: string;
  // 綠界付款資料（ATM 帳號、超商代碼、繳費期限）
  ecpay: {
    bankCode: string;
    vAccount: string;
    paymentNo: string;
    expireAt: Date | string | null;
    simulatePaid: boolean;
    paidAfterCancel: boolean;
  };
  // 沒付款的話，什麼時候自動取消
  payExpireAt: Date | string | null;
  // 7-11 交貨便
  logistics: { created: boolean; statusMessage: string; statusAt: Date | string | null };
};

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700",
  shipped: "bg-brand-soft text-brand-navy",
  completed: "bg-green-50 text-green-700",
  cancelled: "bg-mist text-ink/50",
};

// 訂單卡片：會員的「我的訂單」和後台都用這個顯示訂單內容
// extra：放在訂單內容下面的區塊（例如會員的匯款資訊）
export default function OrderCard({
  order,
  actions,
  extra,
}: {
  order: OrderView;
  actions?: React.ReactNode;
  extra?: React.ReactNode;
}) {
  const d = order.delivery;
  // 已取消的訂單通常不顯示付款狀態；但取消後才收到付款（要退款）的要顯示「已付款」
  const showPaymentStatus = order.paymentMethod !== "cod" && (order.status !== "cancelled" || order.paymentStatus === "paid");
  return (
    <article className="rounded-2xl border border-line bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-bold tabular-nums text-ink">
            <span className="mr-1.5 text-xs font-medium text-ink/50">訂單編號</span>
            {order.orderNo}
          </p>
          <p className="mt-0.5 text-xs text-ink/50">{formatDate(new Date(order.createdAt))}</p>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[order.status] ?? STATUS_BADGE.pending}`}>
          {orderStatusLabel(order.status)}
        </span>
      </div>

      <ul className="mt-4 flex flex-col gap-3">
        {order.items.map((item, i) => (
          <li key={i} className="flex items-start gap-3">
            <span className="relative h-14 w-11 shrink-0 overflow-hidden rounded-md bg-mist">
              {item.imageUrl && <Image src={item.imageUrl} alt="" fill unoptimized sizes="44px" className="object-cover" />}
            </span>
            <span className="min-w-0 flex-1 text-sm">
              <span className="block text-ink">
                {item.name}
                {item.productNo && <span className="ml-1.5 text-xs tabular-nums text-ink/40">#{item.productNo}</span>}
              </span>
              <span className="block text-xs text-ink/50">
                {item.customColor ? `自訂 ${item.customColor.toUpperCase()}・` : item.variantName ? `${item.variantName}・` : ""}
                NT${item.price.toLocaleString()} × {item.quantity}
              </span>
              {item.options && <span className="block text-xs text-ink/60">配色：{item.options}</span>}
              {item.note && (
                <span className="mt-1 block whitespace-pre-line rounded-lg bg-cream px-2.5 py-1.5 text-xs text-ink/75">
                  <span className="mr-1 font-medium text-brand-navy">客製化</span>
                  {item.note}
                </span>
              )}
            </span>
            <span className="text-sm tabular-nums text-ink">NT${(item.price * item.quantity).toLocaleString()}</span>
          </li>
        ))}
      </ul>

      <div className="mt-4 grid gap-4 border-t border-line pt-4 text-sm sm:grid-cols-2">
        <dl className="flex flex-col gap-1 text-ink/70">
          <div>
            <dt className="inline text-ink/50">配送：</dt>
            <dd className="inline">
              {d.method === "cvs"
                ? `超商取貨（${cvsBrandLabel(d.cvsBrand)} ${d.cvsStore}${d.cvsStoreId ? `門市・店號 ${d.cvsStoreId}` : ""}）`
                : d.method === "pickup"
                  ? `門市自取${d.address ? `（${d.address}）` : ""}`
                  : `宅配到府（${d.address}）`}
            </dd>
          </div>
          <div>
            <dt className="inline text-ink/50">{d.method === "pickup" ? "取貨人：" : "收件人："}</dt>
            <dd className="inline">
              {d.recipientName}・{d.phone}
            </dd>
          </div>
          {(d.preferredDate || d.preferredTime) && (
            <div>
              <dt className="inline text-ink/50">希望到貨：</dt>
              <dd className="inline">
                <span className="font-medium text-ink">
                  {[d.preferredDate, preferredTimeLabel(d.preferredTime)].filter(Boolean).join(" ")}
                </span>
                <span className="ml-1 text-xs text-ink/45">（依實際物流狀況）</span>
              </dd>
            </div>
          )}
          {order.lineId && (
            <div>
              <dt className="inline text-ink/50">LINE ID：</dt>
              <dd className="inline select-all">{order.lineId}</dd>
            </div>
          )}
          <div>
            <dt className="inline text-ink/50">付款：</dt>
            <dd className="inline">
              {paymentMethodLabel(order.paymentMethod)}
              {showPaymentStatus && (
                <span
                  className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${
                    order.paymentStatus === "paid" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {paymentStatusLabel(order.paymentStatus)}
                </span>
              )}
              {order.paymentMethod === "transfer" && order.transferLast5 && (
                <span className="ml-2 text-xs text-ink/50">末五碼 {order.transferLast5}</span>
              )}
            </dd>
          </div>
          {d.cvsAddress && (
            <div>
              <dt className="inline text-ink/50">門市地址：</dt>
              <dd className="inline">{d.cvsAddress}</dd>
            </div>
          )}
          {order.trackingNo && (
            <div>
              <dt className="inline text-ink/50">{order.logistics.created ? "交貨便代碼：" : "物流單號："}</dt>
              <dd className="inline font-medium text-ink select-all">{order.trackingNo}</dd>
            </div>
          )}
          {order.logistics.statusMessage && (
            <div>
              <dt className="inline text-ink/50">物流狀態：</dt>
              <dd className="inline font-medium text-brand-navy">
                {order.logistics.statusMessage}
                {order.logistics.statusAt && <span className="ml-1.5 text-xs font-normal text-ink/45">{formatDate(new Date(order.logistics.statusAt))}</span>}
              </dd>
            </div>
          )}
          {order.note && (
            <div>
              <dt className="inline text-ink/50">備註：</dt>
              <dd className="inline">{order.note}</dd>
            </div>
          )}
        </dl>
        <dl className="flex flex-col gap-1 sm:items-end">
          <div className="flex gap-3 text-ink/60">
            <dt>小計</dt>
            <dd className="tabular-nums">NT${order.subtotal.toLocaleString()}</dd>
          </div>
          <div className="flex gap-3 text-ink/60">
            <dt>運費</dt>
            <dd className="tabular-nums">{order.shippingFee === 0 ? "免運" : `NT$${order.shippingFee.toLocaleString()}`}</dd>
          </div>
          <div className="flex items-baseline gap-3">
            <dt className="font-bold text-ink">總計</dt>
            <dd className="text-lg font-black tabular-nums text-brand-navy">NT${order.total.toLocaleString()}</dd>
          </div>
        </dl>
      </div>

      {extra && <div className="mt-4 border-t border-line pt-4">{extra}</div>}
      {actions && <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-line pt-4">{actions}</div>}
    </article>
  );
}

// 資料庫的訂單 → 畫面用的資料
export function toOrderView(o: {
  _id: { toString(): string };
  orderNo: string;
  createdAt: Date;
  status?: string | null;
  items: {
    productNo?: string | null;
    name: string;
    variantName?: string | null;
    colorName?: string | null;
    customColor?: string | null;
    imageUrl?: string | null;
    price: number;
    quantity: number;
    note?: string | null;
    options?: string | null;
  }[];
  subtotal: number;
  shippingFee: number;
  total: number;
  delivery?: {
    method: string;
    recipientName: string;
    phone: string;
    address?: string | null;
    cvsBrand?: string | null;
    cvsStore?: string | null;
    cvsStoreId?: string | null;
    cvsAddress?: string | null;
    preferredDate?: string | null;
    preferredTime?: string | null;
  } | null;
  note?: string | null;
  trackingNo?: string | null;
  paymentMethod?: string | null;
  paymentStatus?: string | null;
  transferLast5?: string | null;
  lineId?: string | null;
  ecpay?: {
    bankCode?: string | null;
    vAccount?: string | null;
    paymentNo?: string | null;
    expireAt?: Date | null;
    simulatePaid?: boolean | null;
    paidAfterCancel?: boolean | null;
  } | null;
  payExpireAt?: Date | null;
  logistics?: { logisticsId?: string | null; statusMessage?: string | null; statusAt?: Date | null } | null;
}): OrderView {
  const d = o.delivery;
  return {
    id: o._id.toString(),
    orderNo: o.orderNo,
    createdAt: o.createdAt,
    status: o.status ?? "pending",
    items: o.items.map((i) => ({
      productNo: i.productNo ?? "",
      name: i.name,
      variantName: specLabel(i.variantName, i.colorName),
      customColor: i.customColor ?? "",
      imageUrl: i.imageUrl ?? "",
      price: i.price,
      quantity: i.quantity,
      note: i.note ?? "",
      options: i.options ?? "",
    })),
    subtotal: o.subtotal,
    shippingFee: o.shippingFee,
    total: o.total,
    delivery: {
      method: d?.method ?? "home",
      recipientName: d?.recipientName ?? "",
      phone: d?.phone ?? "",
      address: d?.address ?? "",
      cvsBrand: d?.cvsBrand ?? "",
      cvsStore: d?.cvsStore ?? "",
      cvsStoreId: d?.cvsStoreId ?? "",
      cvsAddress: d?.cvsAddress ?? "",
      preferredDate: d?.preferredDate ?? "",
      preferredTime: d?.preferredTime ?? "",
    },
    note: o.note ?? "",
    trackingNo: o.trackingNo ?? "",
    paymentMethod: o.paymentMethod ?? "cod",
    paymentStatus: o.paymentStatus === "paid" ? "paid" : "unpaid",
    transferLast5: o.transferLast5 ?? "",
    lineId: o.lineId ?? "",
    ecpay: {
      bankCode: o.ecpay?.bankCode ?? "",
      vAccount: o.ecpay?.vAccount ?? "",
      paymentNo: o.ecpay?.paymentNo ?? "",
      expireAt: o.ecpay?.expireAt ?? null,
      simulatePaid: Boolean(o.ecpay?.simulatePaid),
      paidAfterCancel: Boolean(o.ecpay?.paidAfterCancel),
    },
    payExpireAt: o.payExpireAt ?? null,
    logistics: {
      created: Boolean(o.logistics?.logisticsId),
      statusMessage: o.logistics?.statusMessage ?? "",
      statusAt: o.logistics?.statusAt ?? null,
    },
  };
}
