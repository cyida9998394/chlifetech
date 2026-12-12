// 前台的配送方式：宅配、超商取貨；前端和後端共用
export const DELIVERY_METHODS = [
  { value: "home", label: "宅配到府", hint: "送到您指定的地址" },
  { value: "cvs", label: "超商取貨", hint: "到附近的便利商店取貨" },
] as const;

// 門市自取只給後台的「人工訂單」用（親友訂購），前台看不到也不能選
export const PICKUP_DELIVERY = { value: "pickup", label: "門市自取", hint: "到門市取貨，免運費" } as const;

export type DeliveryMethod = (typeof DELIVERY_METHODS)[number]["value"];

export const DEFAULT_DELIVERY: DeliveryMethod = "home";

export function findDelivery(value: unknown) {
  return DELIVERY_METHODS.find((d) => d.value === value);
}

export function deliveryLabel(value: unknown) {
  if (value === PICKUP_DELIVERY.value) return PICKUP_DELIVERY.label;
  return findDelivery(value)?.label ?? "宅配到府";
}
