"use client";

import { useEffect, useState } from "react";
import { Buta, MotifStrip, motifUrl } from "../motifs";
import { palette } from "@/lib/themes";
import type { Product, PublicRecord } from "@/lib/schema";
import { Bag } from "./Bag";
import { Compare } from "../Compare";

const money = (n: number) => `₹${n.toLocaleString("en-IN")}`;
/** A count of 0 is sold out even if an older record still says inStock. */
const available = (p: Product) => p.inStock && p.quantity !== 0;
const outLabel = (p: Product) => (p.quantity === 0 ? "Sold out" : "Out of stock");
const stockLine = (p: Product) => (p.quantity === undefined ? null : p.quantity <= 10 ? `Only ${p.quantity} left` : `${p.quantity} in stock`);

/* eslint-disable @next/next/no-img-element */
function Picture({ product, color, pattern, className = "" }: { product: Product; color: string; pattern: boolean; className?: string }) {
  return product.photo
    ? <img src={product.photo} alt={product.name} loading="lazy" className={`aspect-square w-full object-cover ${className}`} />
    : <div className={`grid aspect-square w-full place-items-center p-4 text-center font-display text-xl ${className}`} style={{ backgroundColor: "#efe8da", backgroundImage: pattern ? motifUrl(`${color}1f`) : undefined, color }}>{product.name}</div>;
}

/** The shop website. The same component renders the public page and the owner's live preview. */
export function Site({ record, preview = false }: { record: PublicRecord; preview?: boolean }) {
  const [qty, setQty] = useState<Record<string, number>>({});
  const [bagOpen, setBagOpen] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [split, setSplit] = useState(50);
  const [category, setCategory] = useState("All");
  const b = record.business;
  const t = palette(b);
  const buta = t.motif === "buta";
  const template = b.template ?? "heritage";
  const categories = ["All", ...new Set(record.products.map((p) => p.category).filter((c): c is string => Boolean(c)))];
  const shown = category === "All" || !categories.includes(category) ? record.products : record.products.filter((p) => p.category === category);
  const product = record.products.find((p) => p.id === open);
  const count = Object.values(qty).reduce((s, n) => s + n, 0);
  const place = [b.address, b.city, b.state].filter(Boolean).join(", ");
  const headline = b.headline ?? b.tagline ?? b.name ?? "Your shop";
  const cover = record.banner ?? record.products.find((p) => p.photo)?.photo;

  // A shared product link (#p-<id>) opens that product.
  useEffect(() => {
    const match = /^#p-(.+)$/.exec(location.hash);
    if (match) setOpen(match[1]);
  }, []);
  useEffect(() => { setQty({}); }, [record.version]);
  useEffect(() => { setSplit(50); }, [open]);
  useEffect(() => {
    if (!open && !bagOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(null); setBagOpen(false); } };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open, bagOpen]);

  const change = (id: string, by: number) => setQty((q) => ({ ...q, [id]: Math.max(0, Math.min(20, record.products.find((p) => p.id === id)?.quantity ?? 20, (q[id] ?? 0) + by)) }));
  const add = (id: string) => { change(id, 1); setOpen(null); setBagOpen(true); };

  const cta = (
    <div className="flex flex-wrap gap-3">
      <a href="#shop" className="rounded-full px-6 py-3 text-sm font-semibold" style={template === "bazaar" ? { background: "#fff", color: t.main } : { background: t.main, color: "#fff" }}>Shop the collection</a>
      {b.whatsapp && <a href={`https://wa.me/91${b.whatsapp}`} target="_blank" rel="noreferrer" className="rounded-full border-2 px-6 py-3 text-sm font-semibold" style={{ borderColor: template === "bazaar" ? "#fff" : t.main, color: template === "bazaar" ? "#fff" : t.main }}>Chat on WhatsApp</a>}
    </div>
  );

  return (
    <div className="min-h-screen text-ink" style={{ background: template === "gallery" ? "#fff" : t.paper, fontFamily: `var(${t.fonts.body}), system-ui, sans-serif`, ["--font-display" as string]: `var(${t.fonts.display}), system-ui, sans-serif` }}>
      {b.announcement && <p className="px-4 py-2 text-center text-xs font-medium text-white" style={{ background: t.deep }}>{b.announcement}</p>}
      <header className="sticky top-0 z-30 border-b border-black/10 backdrop-blur" style={{ background: `${template === "gallery" ? "#ffffff" : t.paper}ee` }}>
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
          <a href="#top" className="flex min-w-0 items-center gap-2 font-display text-xl font-semibold" style={{ color: t.main }}>{buta ? <Buta className="size-6 shrink-0" /> : <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold text-white" style={{ background: t.main }}>{(b.name ?? "S").charAt(0).toUpperCase()}</span>}<span className="truncate">{b.name ?? "Your shop"}</span></a>
          <nav className="ml-auto hidden gap-6 text-sm font-medium md:flex" aria-label="Shop sections">
            <a href="#shop">Shop</a>{b.story && <a href="#story">Our story</a>}{record.faq?.length ? <a href="#faq">Questions</a> : null}<a href="#visit">Contact</a>
          </nav>
          <button className="ml-auto shrink-0 rounded-full px-4 py-2 text-sm font-semibold text-white md:ml-0" style={{ background: t.main }} onClick={() => setBagOpen(true)}>Bag{count > 0 ? ` · ${count}` : ""}</button>
        </div>
      </header>

      <div id="top">
        {template === "heritage" && (
          <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 md:grid-cols-[1.05fr_1fr] md:py-16">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em]" style={{ color: t.accent }}>{buta && <Buta className="size-3" />}{[b.city, b.state].filter(Boolean).join(", ") || "Your town"}</p>
              <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.08] sm:text-6xl" style={{ color: t.deep }}>{headline}</h1>
              <p className="mt-5 max-w-md text-base text-black/70">{b.headline ? b.tagline ?? b.description : b.description}</p>
              <div className="mt-7">{cta}</div>
            </div>
            <div className="relative mx-auto w-full max-w-md">
              {/* An arched window, as seen in old market fronts. */}
              <div className="overflow-hidden rounded-t-[999px] rounded-b-2xl border-[10px] bg-white shadow-2xl" style={{ borderColor: t.main }}>
                {cover ? <img src={cover} alt="" className="aspect-[4/5] w-full object-cover" /> : <div className="aspect-[4/5]" style={{ backgroundColor: "#efe8da", backgroundImage: buta ? motifUrl(`${t.main}30`) : undefined }} />}
              </div>
              {record.bannerAi && record.banner && <span className="absolute bottom-4 right-4 rounded-full bg-black/60 px-2 py-0.5 text-[10px] text-white">AI illustration</span>}
            </div>
          </section>
        )}
        {template === "bazaar" && (
          <section className="relative isolate">
            {cover ? <img src={cover} alt="" className="absolute inset-0 -z-10 size-full object-cover" /> : null}
            <div className="absolute inset-0 -z-10" style={{ background: cover ? `linear-gradient(100deg, ${t.deep}f2 15%, ${t.main}b8 60%, ${t.main}33)` : t.main }} />
            <div className="mx-auto max-w-6xl px-4 py-20 text-white md:py-28">
              <p className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-widest">{[b.city, b.state].filter(Boolean).join(", ")}</p>
              <h1 className="mt-5 max-w-2xl font-display text-5xl font-bold leading-[1.05] sm:text-7xl">{headline}</h1>
              <p className="mt-5 max-w-lg text-lg text-white/85">{b.headline ? b.tagline ?? b.description : b.description}</p>
              <div className="mt-8">{cta}</div>
              {record.bannerAi && record.banner && <p className="mt-6 text-[11px] text-white/60">Cover picture is an AI illustration.</p>}
            </div>
          </section>
        )}
        {template === "gallery" && (
          <section className="mx-auto max-w-6xl px-4 py-12">
            <h1 className="max-w-4xl font-display text-5xl font-medium leading-[1.02] sm:text-7xl">{headline}</h1>
            <p className="mt-5 max-w-xl text-black/65">{b.headline ? b.tagline ?? b.description : b.description}</p>
            <div className="mt-6">{cta}</div>
            <div className="mt-10 grid grid-cols-3 gap-2 sm:gap-4">
              {record.products.slice(0, 3).map((p, i) => <button key={p.id} onClick={() => setOpen(p.id)} className={i === 1 ? "sm:translate-y-6" : ""} aria-label={`View ${p.name}`}><Picture product={p} color={t.main} pattern={buta} className="rounded-xl" /></button>)}
            </div>
          </section>
        )}
      </div>

      {buta && <MotifStrip color={template === "gallery" ? `${t.main}66` : "#fff8ea"} background={template === "gallery" ? undefined : t.main} height={34} />}

      <section id="shop" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-3xl font-semibold sm:text-4xl" style={{ color: t.deep }}>The collection</h2>
          {categories.length > 2 && <div className="flex flex-wrap gap-2">{categories.map((c) => <button key={c} aria-pressed={category === c} onClick={() => setCategory(c)} className="rounded-full border px-4 py-1.5 text-sm font-medium" style={category === c ? { background: t.main, color: "#fff", borderColor: t.main } : { borderColor: "#00000026" }}>{c}</button>)}</div>}
        </div>
        {!record.products.length && <p className="mt-6 text-sm text-muted">Products will appear here.</p>}
        <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 lg:grid-cols-3">
          {shown.map((p) => (
            <li key={p.id} className="group flex flex-col">
              <button className="relative overflow-hidden rounded-2xl bg-white" onClick={() => { setOpen(p.id); }} aria-label={`View ${p.name}`}>
                <Picture product={p} color={t.main} pattern={buta} className="transition duration-500 group-hover:scale-[1.04]" />
                {p.aiPhoto && <span className="absolute left-2 top-2 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-semibold">AI-styled photo</span>}
                {!available(p) && <span className="absolute inset-x-0 bottom-0 bg-black/70 py-1 text-xs font-semibold text-white">{outLabel(p)}</span>}
              </button>
              <h3 className="mt-3 text-sm font-semibold sm:text-base">{p.name}</h3>
              <p className="text-sm text-black/60"><span className="text-base font-bold text-ink sm:text-lg">{money(p.price)}</span> / {p.unit}</p>
              {available(p) && stockLine(p) && <p className="text-xs font-semibold" style={{ color: t.accent }}>{stockLine(p)}</p>}
              <button className="mt-2 rounded-full border-2 px-4 py-2 text-sm font-semibold disabled:opacity-40" style={{ borderColor: t.main, color: t.main }} disabled={!available(p)} onClick={() => add(p.id)} aria-label={`Add ${p.name} to bag`}>Add to bag</button>
            </li>
          ))}
        </ul>
      </section>

      {b.story && (
        <section id="story" className="scroll-mt-20 text-white" style={{ background: t.deep }}>
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-2">
            {record.gallery?.[0] && <img src={record.gallery[0]} alt="" loading="lazy" className="aspect-square w-full rounded-2xl object-cover" />}
            <div className={record.gallery?.[0] ? "" : "md:col-span-2 md:max-w-3xl"}>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-white/60">Our story</p>
              <h2 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">{b.tagline ?? b.name}</h2>
              <p className="mt-5 whitespace-pre-line leading-relaxed text-white/85">{b.story}</p>
            </div>
          </div>
        </section>
      )}

      {(record.gallery?.length ?? 0) > 1 && (
        <section aria-label="Gallery" className="mx-auto grid max-w-6xl gap-3 px-4 pt-12 sm:grid-cols-2">
          {record.gallery!.slice(1).map((src) => <img key={src} src={src} alt="" loading="lazy" className="aspect-[3/2] w-full rounded-2xl object-cover" />)}
        </section>
      )}
      {record.galleryAi && record.gallery?.length ? <p className="mx-auto max-w-6xl px-4 pt-2 text-right text-[11px] text-muted">Scene pictures are AI illustrations.</p> : null}

      <section aria-label="How to order" className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="font-display text-3xl font-semibold" style={{ color: t.deep }}>How to order</h2>
        <ol className="mt-5 grid gap-4 md:grid-cols-3">
          {[["Choose", "Add the pieces you like to your bag."], ["Send", "Send the order to us on WhatsApp in one tap."], ["Confirm", "We confirm stock, delivery and payment with you directly."]].map(([title, text], i) => (
            <li key={title} className="rounded-2xl border border-black/10 bg-white p-5"><span className="font-display text-3xl font-semibold" style={{ color: t.accent }}>{i + 1}</span><h3 className="mt-2 font-semibold">{title}</h3><p className="mt-1 text-sm text-muted">{text}</p></li>
          ))}
        </ol>
      </section>

      {record.faq?.length ? (
        <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 pb-12">
          <h2 className="font-display text-3xl font-semibold" style={{ color: t.deep }}>Questions</h2>
          <div className="mt-4 space-y-2">{record.faq.map((f) => <details key={f.q} className="rounded-2xl border border-black/10 bg-white p-4"><summary className="cursor-pointer font-semibold">{f.q}</summary><p className="mt-2 text-sm text-muted">{f.a}</p></details>)}</div>
        </section>
      ) : null}

      <section id="visit" className="scroll-mt-20 border-t border-black/10">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl font-semibold" style={{ color: t.deep }}>Visit and contact</h2>
            <p className="mt-3 text-sm">{place}</p>
            {b.hours && <p className="mt-1 text-sm"><b>Hours:</b> {b.hours}</p>}
            {b.deliveryArea && <p className="mt-1 text-sm"><b>Delivery:</b> {b.deliveryArea}</p>}
            <div className="mt-4 flex flex-wrap gap-2 text-sm font-semibold">
              {b.whatsapp && <a className="rounded-full px-4 py-2 text-white" style={{ background: t.main }} href={`https://wa.me/91${b.whatsapp}`} target="_blank" rel="noreferrer">WhatsApp</a>}
              {b.whatsapp && <a className="rounded-full border border-black/20 px-4 py-2" href={`tel:+91${b.whatsapp}`}>Call</a>}
              <a className="rounded-full border border-black/20 px-4 py-2" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${b.name ?? ""}, ${place}`)}`} target="_blank" rel="noreferrer">Find on map</a>
            </div>
          </div>
          <div className="rounded-2xl border border-black/10 bg-white p-5 text-sm">
            <p className="font-semibold">{preview ? "Preview, not signed yet" : `✓ Signature check passed · version ${record.version}`}</p>
            <p className="mt-2 text-muted">{preview ? "Once published, this website is signed so anyone can check it has not been altered." : "This website's details are unchanged since the platform signed them. Business details are self-declared and not verified."}</p>
            {b.fssaiNumber && <p className="mt-2">FSSAI (self-declared): {b.fssaiNumber}</p>}
            {b.gstin && <p>GSTIN (self-declared): {b.gstin}</p>}
            {!preview && <a className="mt-3 inline-block font-semibold underline" href={`/verify?slug=${record.slug}`}>Check it yourself</a>}
          </div>
        </div>
      </section>

      <footer className="text-white" style={{ background: t.deep }}>
        {buta && <MotifStrip color="#ffffff55" height={26} size={24} />}
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-sm">
          <p className="font-display text-lg">{b.name}</p>
          <a href="/" className="text-white/70">Made with Vyapar Setu</a>
        </div>
      </footer>

      {product && (
        <div className="fixed inset-0 z-40 flex overflow-y-auto bg-black/55 p-3" onClick={() => setOpen(null)}>
          <div role="dialog" aria-label={product.name} className="m-auto h-fit shrink-0 grid w-full max-w-3xl overflow-hidden rounded-3xl bg-white md:grid-cols-2" onClick={(e) => e.stopPropagation()}>
            <div>
              {product.aiPhoto && product.original && product.photo ? (
                <>
                  <Compare real={product.original} ai={product.photo} name={product.name} value={split} onChange={setSplit} />
                  <div className="flex gap-1 bg-soft p-2 text-xs font-semibold">
                    <button aria-pressed={split === 0} className={`flex-1 rounded-full py-1.5 ${split === 0 ? "bg-white shadow" : ""}`} onClick={() => setSplit(0)}>AI-styled</button>
                    <button aria-pressed={split === 100} className={`flex-1 rounded-full py-1.5 ${split === 100 ? "bg-white shadow" : ""}`} onClick={() => setSplit(100)}>Original photo</button>
                  </div>
                  <p className="bg-soft px-3 pb-2 text-center text-xs text-muted">Drag the handle to compare with the seller’s original photo.</p>
                </>
              ) : <Picture product={product} color={t.main} pattern={buta} />}
            </div>
            <div className="flex flex-col p-6">
              <button className="self-end rounded-full border px-3 py-1 text-sm" onClick={() => setOpen(null)}>Close</button>
              {product.category && <p className="mt-2 text-xs font-bold uppercase tracking-widest" style={{ color: t.accent }}>{product.category}</p>}
              <h3 className="mt-1 font-display text-2xl font-semibold">{product.name}</h3>
              <p className="mt-2"><span className="text-2xl font-bold">{money(product.price)}</span> <span className="text-muted">/ {product.unit}</span></p>
              {available(product) && stockLine(product) && <p className="mt-1 text-sm font-semibold" style={{ color: t.accent }}>{stockLine(product)}</p>}
              {product.description && <p className="mt-3 text-sm leading-relaxed text-black/70">{product.description}</p>}
              <div className="mt-auto space-y-2 pt-6">
                <button className="w-full rounded-full py-3 text-sm font-semibold text-white disabled:opacity-40" style={{ background: t.main }} disabled={!available(product)} onClick={() => add(product.id)}>{available(product) ? "Add to bag" : outLabel(product)}</button>
                {b.whatsapp && <a className="block w-full rounded-full border py-3 text-center text-sm font-semibold" target="_blank" rel="noreferrer" href={`https://wa.me/91${b.whatsapp}?text=${encodeURIComponent(`Hello ${b.name}, I have a question about ${product.name} (${money(product.price)}).`)}`}>Ask on WhatsApp</a>}
              </div>
            </div>
          </div>
        </div>
      )}
      {bagOpen && <Bag record={record} qty={qty} change={change} clear={() => setQty({})} close={() => setBagOpen(false)} preview={preview} color={t.main} />}
    </div>
  );
}
