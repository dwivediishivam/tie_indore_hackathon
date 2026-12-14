import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Site } from "@/components/site/Site";
import { SAMPLE_SHOPS } from "@/lib/samples";

export const generateStaticParams = () => SAMPLE_SHOPS.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const shop = SAMPLE_SHOPS.find((s) => s.slug === slug);
  return shop ? { title: `${shop.record.business.name} · sample shop`, description: shop.record.business.description } : { title: "Shop not found" };
}

export default async function SampleShop({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = SAMPLE_SHOPS.find((s) => s.slug === slug);
  if (!shop) notFound();
  return (
    <>
      <p className="bg-ink px-4 py-2 text-center text-xs text-white">Sample shop, made up for the demo. Ordering is off. <Link href="/shops" className="font-semibold underline">All shops</Link></p>
      <Site preview record={shop.record} />
    </>
  );
}
