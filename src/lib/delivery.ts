// 前台的配送方式：只有 7-11 超商取貨（綠界交貨便 C2C）；前端和後端共用
// 宅配（home）只留給舊訂單和後台人工訂單顯示用
export const DELIVERY_METHODS = [{ value: "cvs", label: "7-11 超商取貨", hint: "到您選的 7-ELEVEN 門市取貨" }] as const;

// 舊訂單、人工訂單才會出現的宅配
const HOME_DELIVERY = { value: "home", label: "宅配到府" } as const;

// 官網超商取貨只有 7-11
export const STOREFRONT_CVS_BRAND = "711";

// 門市自取只給後台的「人工訂單」用（親友訂購），前台看不到也不能選
export const PICKUP_DELIVERY = { value: "pickup", label: "門市自取", hint: "到門市取貨，免運費" } as const;

export type DeliveryMethod = (typeof DELIVERY_METHODS)[number]["value"];

export const DEFAULT_DELIVERY: DeliveryMethod = "cvs";

export function findDelivery(value: unknown) {
  return DELIVERY_METHODS.find((d) => d.value === value);
}

export function deliveryLabel(value: unknown) {
  if (value === PICKUP_DELIVERY.value) return PICKUP_DELIVERY.label;
  if (value === HOME_DELIVERY.value) return HOME_DELIVERY.label;
  return findDelivery(value)?.label ?? "超商取貨";
}
