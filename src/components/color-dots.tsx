// 小小的顏色圓點，列出產品有哪些顏色；款式類的產品改顯示「N 款」
export default function ColorDots({
  variants,
  variantType = "color",
  size = "sm",
}: {
  variants: { name: string; color: string }[];
  variantType?: "color" | "style";
  size?: "sm" | "md";
}) {
  if (variants.length === 0) return null;
  const names = variants.map((v) => v.name).join("、");
  if (variantType === "style") {
    return (
      <span
        title={names}
        aria-label={`款式：${names}`}
        className={`inline-flex items-center rounded-full bg-mist px-2 py-0.5 text-ink/60 ${size === "md" ? "text-xs" : "text-[11px]"}`}
      >
        {variants.length} 款可選
      </span>
    );
  }
  const dot = size === "md" ? "h-4 w-4" : "h-3 w-3";
  return (
    <span className="inline-flex items-center gap-1" aria-label={`顏色：${names}`}>
      {variants.map((v) => (
        <span
          key={v.name}
          title={v.name}
          className={`${dot} rounded-full border border-ink/20`}
          style={{ backgroundColor: v.color }}
        />
      ))}
    </span>
  );
}
