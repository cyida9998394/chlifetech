import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ColorConfigurator from "@/components/color-configurator";
import { getPublicProduct } from "@/lib/public-products";
import { toProductViewData } from "@/lib/product-view-data";
import { getShippingSettings } from "@/lib/shipping";
import { shopClosedMessage } from "@/lib/shop-status";

export async function generateMetadata({ params }: PageProps<"/products/[id]/customize">): Promise<Metadata> {
  const { id } = await params;
  const product = await getPublicProduct(id);
  if (!product) return { title: "找不到產品｜CH LIFE TECH 承禾生活科技" };
  return {
    title: `客製配色：${product.name}｜CH LIFE TECH 承禾生活科技`,
    alternates: { canonical: `/products/${id}/customize` },
  };
}

// 獨立的客製配色頁：產品有開啟客製配色、而且至少一個款式有換色部位才有這頁
export default async function CustomizePage({ params, searchParams }: PageProps<"/products/[id]/customize">) {
  const { id } = await params;
  const query = await searchParams;
  const product = await getPublicProduct(id);
  if (!product) notFound();
  const data = toProductViewData(product);
  if (!data.colorCustom || !data.variants.some((v) => v.customParts.length > 0)) notFound();
  const [shipping, closedMessage] = await Promise.all([getShippingSettings(), shopClosedMessage()]);
  const style = typeof query.style === "string" ? query.style : undefined;

  return (
    <article className="bg-white">
      <div className="mx-auto max-w-5xl px-6 py-10 lg:px-10 lg:py-14">
        <Link href={`/products/${id}`} className="text-sm text-ink/50 hover:text-ink">
          ← 回商品頁
        </Link>
        <header className="m-stagger-children mt-6 mb-8 text-center">
          <p className="text-xs font-medium tracking-[0.3em] text-ink/40">CUSTOMIZE</p>
          <h1 className="mt-2 text-2xl font-black text-ink sm:text-3xl">{data.name}</h1>
          <p className="mt-2 text-sm text-ink/55">選款式、選部位，點色塊就能看到配色效果</p>
        </header>
        <ColorConfigurator product={data} initialStyle={style} shipping={shipping} closedMessage={closedMessage} />
      </div>
    </article>
  );
}
