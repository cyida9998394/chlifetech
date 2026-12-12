import Image from "next/image";
import { liftFilter } from "@/lib/custom-colors";

export type ColorLayer = { maskUrl: string; color: string; lift: number };

// 客製配色預覽：底圖上面一層一層疊換色部位
// 每個部位：在遮罩範圍內放一張「轉灰階、調亮」的底圖，再用 multiply 疊上顏色
// 這樣黑色的外殼也能換成淺色，同時保留原本的紋理和光影；底圖和遮罩要是同樣尺寸的圖片
export default function CustomColorPreview({
  baseUrl,
  layers,
  alt,
  priority,
  sizes = "(min-width: 768px) 45vw, 100vw",
}: {
  baseUrl: string;
  layers: ColorLayer[];
  alt: string;
  priority?: boolean;
  sizes?: string;
}) {
  const unoptimized = baseUrl.startsWith("https://") || baseUrl.startsWith("/api/");
  return (
    <div className="relative h-full w-full">
      <Image src={baseUrl} alt={alt} fill priority={priority} unoptimized={unoptimized} sizes={sizes} className="object-cover" />
      {layers.map((layer) => {
        const mask = `url("${layer.maskUrl}")`;
        return (
          // 遮罩的大小和位置要跟底圖的 object-cover 一樣，才會對齊
          <div
            key={layer.maskUrl}
            aria-hidden
            className="absolute inset-0 isolate"
            style={{
              maskImage: mask,
              WebkitMaskImage: mask,
              maskSize: "cover",
              WebkitMaskSize: "cover",
              maskPosition: "center",
              WebkitMaskPosition: "center",
              maskRepeat: "no-repeat",
              WebkitMaskRepeat: "no-repeat",
            }}
          >
            <Image
              src={baseUrl}
              alt=""
              fill
              unoptimized={unoptimized}
              sizes={sizes}
              className="object-cover"
              style={{ filter: liftFilter(layer.lift) }}
            />
            <div className="absolute inset-0 transition-colors duration-200" style={{ backgroundColor: layer.color, mixBlendMode: "multiply" }} />
          </div>
        );
      })}
    </div>
  );
}
