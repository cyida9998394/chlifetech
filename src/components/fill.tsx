// 公司或門市資訊還沒填時顯示的黃色提醒（上線前要全部填好）
export default function Fill({ value }: { value: string | number }) {
  if (value !== "" && value !== null && value !== undefined) return <>{value}</>;
  return <span className="rounded bg-amber-100 px-1.5 py-0.5 text-sm font-medium text-amber-800">請填寫</span>;
}
