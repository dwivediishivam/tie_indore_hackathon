import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { Site } from "@/components/site/Site";
import { Alert } from "@/components/ui";
import { dodoReady } from "@/lib/dodo";
import { SAMPLE_SHOPS } from "@/lib/samples";

export const generateStaticParams = () => SAMPLE_SHOPS.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const shop = SAMPLE_SHOPS.find((s) => s.slug === slug);
  return shop ? { title: `${shop.record.business.name} · sample shop`, description: shop.record.business.description } : { title: "Shop not found" };
}

export default async function SampleShop({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { slug } = await params;
  const { order, status } = await searchParams;
  const shop = SAMPLE_SHOPS.find((s) => s.slug === slug);
  if (!shop) notFound();
  return (
    <>
      <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-ink px-4 py-2.5 text-center text-sm text-white">
        <span>Sample shop, made up for the demo. Pay online works in test mode: no real money moves.</span>
        <Link href="/shops" className="inline-flex items-center gap-1 font-semibold underline-offset-4 hover:underline"><ArrowLeft className="size-4" />All shops</Link>
      </p>
      {order && status && (
        <div className="mx-auto max-w-2xl px-4 pt-4">
          <Alert tone={status === "succeeded" ? "success" : "warning"}>
            {status === "succeeded" ? `Test payment received for order ${order}. Thank you!` : `The test payment for order ${order} did not go through. You can try again from your bag.`}
          </Alert>
        </div>
      )}
      <Site preview sample online={dodoReady()} record={shop.record} />
      {shop.credits && (
        <p className="bg-ink px-4 py-4 text-center text-xs leading-relaxed text-white/70">
          Photos:{" "}
          {shop.credits.map((c, i) => (
            <Fragment key={c.source}>
              {i > 0 && " · "}
              <a href={c.source} className="underline underline-offset-2 hover:text-white">{c.product}</a> by {c.author}, <a href={c.licenceUrl} className="underline underline-offset-2 hover:text-white">{c.licence}</a>
            </Fragment>
          ))}
        </p>
      )}
    </>
  );
}
