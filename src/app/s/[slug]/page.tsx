import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Site } from "@/components/site/Site";
import { Alert } from "@/components/ui";
import { dodoReady } from "@/lib/dodo";
import { publicKeyOf, verifyRecord } from "@/lib/signing";
import { signingKey } from "@/lib/server/keys";
import { store } from "@/lib/server/store";

export const dynamic = "force-dynamic";

const loadShop = cache((slug: string) => store().loadBySlug(slug));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const shop = await loadShop((await params).slug);
  if (!shop?.published || !verifyRecord(shop.published, publicKeyOf(signingKey()))) return { title: "Shop not found" };
  const { record } = shop.published;
  const b = record.business;
  const title = `${b.name}, ${b.city}`;
  const description = b.tagline ?? b.description ?? `Order from ${b.name} in ${b.city}.`;
  const image = record.banner ?? record.products.find((p) => p.photo)?.photo;
  return { title: { absolute: title }, description, openGraph: { title, description, type: "website", ...(image ? { images: [image] } : {}) } };
}

export default async function Storefront({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const shop = await loadShop((await params).slug);
  // Dodo sends the buyer back with ?order=…&status=…; the owner's app confirms the payment from Dodo itself.
  const { order, status } = await searchParams;
  if (!shop?.published) notFound();
  const { record } = shop.published;
  // A record that fails its check is not shown as a shop.
  if (!verifyRecord(shop.published, publicKeyOf(signingKey())))
    return <main className="mx-auto max-w-2xl px-4 py-16"><Alert>This shop record failed its signature check and has been hidden.</Alert></main>;
  const b = record.business;
  const structured = {
    "@context": "https://schema.org", "@type": "Store", name: b.name, description: b.description ?? b.tagline,
    address: { "@type": "PostalAddress", streetAddress: b.address, addressLocality: b.city, addressRegion: b.state, addressCountry: "IN" },
    telephone: b.whatsapp ? `+91${b.whatsapp}` : undefined,
    makesOffer: record.products.map((p) => ({ "@type": "Offer", price: p.price, priceCurrency: "INR", availability: `https://schema.org/${p.inStock ? "InStock" : "OutOfStock"}`, itemOffered: { "@type": "Product", name: p.name } })),
  };
  return (
    <>
      {/* "<" is escaped so no seller text can close the script tag. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }} />
      {order && status && (
        <div className="mx-auto max-w-2xl px-4 pt-4">
          <Alert tone={status === "succeeded" ? "success" : "warning"}>
            {status === "succeeded" ? `Payment received for order ${order}. Thank you! ${b.name} will be in touch.` : `The payment for order ${order} did not go through. You can try again from your bag.`}
          </Alert>
        </div>
      )}
      <Site record={record} online={dodoReady()} />
    </>
  );
}
