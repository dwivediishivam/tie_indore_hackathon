import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { publicKeyOf, verifyRecord } from "@/lib/signing";
import { signingKey } from "@/lib/server/keys";
import { store } from "@/lib/server/store";
import { themeColor } from "@/lib/themes";
import { Cart } from "./Cart";

export const dynamic = "force-dynamic";

const loadShop = cache((slug: string) => store().loadBySlug(slug));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const shop = await loadShop((await params).slug);
  if (!shop?.published || !verifyRecord(shop.published, publicKeyOf(signingKey()))) return { title: "Store not found" };
  const b = shop.published.record.business;
  const title = `${b.name}, ${b.city}`;
  const description = b.tagline ?? b.description ?? `Order from ${b.name} in ${b.city}.`;
  return { title, description, openGraph: { title, description, type: "website" } };
}

export default async function Storefront({ params }: { params: Promise<{ slug: string }> }) {
  const shop = await loadShop((await params).slug);
  if (!shop?.published) notFound();
  const { record } = shop.published;
  const intact = verifyRecord(shop.published, publicKeyOf(signingKey()));
  // A record that fails its check is not shown as a shop.
  if (!intact) return <main className="mx-auto max-w-2xl px-4 py-12"><p role="alert" className="card border-brand">This store record failed its signature check and has been hidden.</p></main>;
  const b = record.business;
  const color = themeColor(b.theme);
  const place = [b.address, b.city, b.state].filter(Boolean).join(", ");
  const structured = {
    "@context": "https://schema.org", "@type": "Store", name: b.name, description: b.description ?? b.tagline,
    address: { "@type": "PostalAddress", streetAddress: b.address, addressLocality: b.city, addressRegion: b.state, addressCountry: "IN" },
    telephone: b.whatsapp ? `+91${b.whatsapp}` : undefined,
    makesOffer: record.products.map((p) => ({ "@type": "Offer", price: p.price, priceCurrency: "INR", availability: `https://schema.org/${p.inStock ? "InStock" : "OutOfStock"}`, itemOffered: { "@type": "Product", name: p.name } })),
  };
  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      {/* "<" is escaped so no seller text can close the script tag. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }} />
      <div className="overflow-hidden rounded-2xl text-white" style={{ background: color }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {record.banner && <img src={record.banner} alt="Decorative store banner" className="h-36 w-full object-cover sm:h-48" />}
        <div className="p-5">
          <h1 className="text-3xl font-bold">{b.name}</h1>
          {b.tagline && <p className="mt-1 font-medium">{b.tagline}</p>}
          <p className="mt-1 text-sm">{[b.city, b.state].filter(Boolean).join(", ")}</p>
        </div>
      </div>
      {record.banner && <p className="mt-1 text-right text-[11px] text-muted">Banner is a decorative illustration, not a product photo.</p>}
      <nav className="mt-3 flex gap-4 text-sm font-medium" aria-label="Store sections"><a href="#products">Products</a><a href="#about">About</a><a href="#visit">Visit and contact</a></nav>
      <section id="products" aria-label="Products">
        <Cart key={record.version} slug={record.slug} version={record.version} products={record.products} hasUpi={Boolean(b.upiId)} payHost={b.paymentLink ? new URL(b.paymentLink).hostname : null} hasWhatsapp={Boolean(b.whatsapp)} sellerName={b.name ?? "this seller"} color={color} />
      </section>
      <section id="about" className="card mt-4">
        <h2 className="font-semibold">About {b.name}</h2>
        <p className="mt-1 text-sm text-muted">{b.description ?? `${b.name} is a business in ${b.city}.`}</p>
      </section>
      <section id="visit" className="card mt-4 space-y-1 text-sm">
        <h2 className="font-semibold">Visit and contact</h2>
        <p>{place}</p>
        {b.hours && <p><b>Hours:</b> {b.hours}</p>}
        {b.deliveryArea && <p><b>Delivery:</b> {b.deliveryArea}</p>}
        <div className="flex flex-wrap gap-2 pt-2">
          {b.whatsapp && <a className="btn-quiet" href={`https://wa.me/91${b.whatsapp}`} target="_blank" rel="noreferrer">Message on WhatsApp</a>}
          {b.whatsapp && <a className="btn-quiet" href={`tel:+91${b.whatsapp}`}>Call</a>}
          <a className="btn-quiet" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${b.name}, ${place}`)}`} target="_blank" rel="noreferrer">Find on map</a>
        </div>
      </section>
      <div className="mt-4 rounded-xl bg-soft p-3 text-sm">
        Signature check passed · version {record.version}. <Link className="text-deep underline" href={`/verify?slug=${record.slug}`}>Check it yourself</Link>
        <p className="mt-1 text-xs text-muted">The signature shows this record is unchanged since the platform signed it. Business details are self-declared and not verified.</p>
        {b.fssaiNumber && <p className="mt-1 text-xs">FSSAI (self-declared): {b.fssaiNumber}</p>}
        {b.gstin && <p className="text-xs">GSTIN (self-declared): {b.gstin}</p>}
      </div>
    </main>
  );
}
