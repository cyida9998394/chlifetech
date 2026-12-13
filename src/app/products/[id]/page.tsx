import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicProduct } from "@/lib/public-products";
import ProductView from "@/components/product-view";
import { getShippingSettings } from "@/lib/shipping";
import { toProductViewData } from "@/lib/product-view-data";
import { shopClosedMessage } from "@/lib/shop-status";

export async function generateMetadata({ params }: PageProps<"/products/[id]">): Promise<Metadata> {
  const { id } = await params;
  const product = await getPublicProduct(id);
  if (!product) return { title: "找不到產品｜CH LIFE TECH 承禾生活科技" };
  const title = `${product.name}｜CH LIFE TECH 承禾生活科技`;
  const description = product.summary || undefined;
  // 分享到 LINE、Facebook 時的預覽：標題、介紹和產品主圖
  const image = product.imageUrl || product.variants?.find((v) => v.imageUrl)?.imageUrl;
  return {
    title,
    description,
    alternates: { canonical: `/products/${id}` },
    openGraph: {
      type: "website",
      siteName: "CH LIFE TECH 承禾生活科技",
      title,
      description,
      url: `/products/${id}`,
      images: image ? [{ url: image, alt: product.name }] : undefined,
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description },
  };
}

export default async function ProductPage({ params }: PageProps<"/products/[id]">) {
  const { id } = await params;
  const product = await getPublicProduct(id);
  if (!product) notFound();
  const [shipping, closedMessage] = await Promise.all([getShippingSettings(), shopClosedMessage()]);

  return (
    <article className="bg-white">
      <div className="mx-auto max-w-6xl px-6 py-10 lg:px-10 lg:py-14">
        <Link href="/#products" className="text-sm text-ink/50 hover:text-ink">
          ← 回產品選物
        </Link>

        <ProductView shipping={shipping} product={toProductViewData(product)} closedMessage={closedMessage} />
      </div>
    </article>
  );
}
