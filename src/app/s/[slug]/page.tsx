import Link from "next/link";
import { notFound } from "next/navigation";
import { publicKeyOf, verifyRecord } from "@/lib/signing";
import { signingKey } from "@/lib/server/keys";
import { store } from "@/lib/server/store";
import { themeColor } from "@/lib/themes";
import { Cart } from "./Cart";

export const dynamic = "force-dynamic";

export default async function Storefront({ params }: { params: Promise<{ slug: string }> }) {
  const shop = await store().loadBySlug((await params).slug);
  if (!shop?.published) notFound();
  const { record } = shop.published;
  const intact = verifyRecord(shop.published, publicKeyOf(signingKey()));
  // A record that fails its check is not shown as a shop.
  if (!intact) return <main className="mx-auto max-w-2xl px-4 py-12"><p role="alert" className="card border-brand">This store record failed its signature check and has been hidden.</p></main>;
  const b = record.business;
  const color = themeColor(b.theme);
  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <div className="rounded-2xl p-5 text-white" style={{ background: color }}>
        <h1 className="text-3xl font-bold">{b.name}</h1>
        {b.tagline && <p className="mt-1 font-medium">{b.tagline}</p>}
        <p className="mt-1 text-sm">{[b.city, b.state].filter(Boolean).join(", ")}</p>
      </div>
      {b.description && <p className="mt-2">{b.description}</p>}
      <div className="mt-3 rounded-xl bg-soft p-3 text-sm">
        Signature check passed · version {record.version}. <Link className="text-deep underline" href={`/verify?slug=${record.slug}`}>Check it yourself</Link>
        <p className="mt-1 text-xs text-muted">The signature shows this record is unchanged since the platform signed it. Business details are self-declared and not verified.</p>
        {b.fssaiNumber && <p className="mt-1 text-xs">FSSAI (self-declared): {b.fssaiNumber}</p>}
        {b.gstin && <p className="text-xs">GSTIN (self-declared): {b.gstin}</p>}
      </div>
      <Cart key={record.version} slug={record.slug} version={record.version} products={record.products} hasUpi={Boolean(b.upiId)} hasWhatsapp={Boolean(b.whatsapp)} sellerName={b.name ?? "this seller"} color={color} />
      {b.whatsapp && <a className="btn-quiet mt-3 w-full" href={`https://wa.me/91${b.whatsapp}`} target="_blank" rel="noreferrer">Message on WhatsApp</a>}
    </main>
  );
}
