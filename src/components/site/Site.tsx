"use client";

/* eslint-disable @next/next/no-img-element */
import { ChevronDown, MapPin, MessageCircle, Phone, Plus, ShieldCheck, ShoppingBag, Sparkles } from "lucide-react";
import { type CSSProperties, useEffect, useState } from "react";
import { Buta, MotifStrip, motifUrl } from "../motifs";
import { palette } from "@/lib/themes";
import type { Product, PublicRecord } from "@/lib/schema";
import { Dialog } from "../ui/dialog";
import { Bag } from "./Bag";
import { GeneratedSite } from "./GeneratedSite";
import { Compare } from "../Compare";

const money = (n: number) => `₹${n.toLocaleString("en-IN")}`;
/** A count of 0 is sold out even if an older record still says inStock. */
const available = (p: Product) => p.inStock && p.quantity !== 0;
const stockLine = (p: Product) => (p.quantity === undefined ? null : p.quantity <= 10 ? `Only ${p.quantity} left` : `${p.quantity} in stock`);
const pill = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-40 [&_svg]:size-4";

/** The shop website. The same component renders the public page and the owner's live preview. */
export function Site(props: { record: PublicRecord; preview?: boolean; online?: boolean; sample?: boolean }) {
  return props.record.page ? <GeneratedSite {...props} /> : <ClassicSite {...props} />;
}

/** The standard layout, themed by the shop's template and brand kit. */
function ClassicSite({ record, preview = false, online = false, sample = false }: { record: PublicRecord; preview?: boolean; online?: boolean; sample?: boolean }) {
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
  // Dialogs render outside this tree, so they take the shop's fonts and focus colour explicitly.
  const brandStyle = { fontFamily: `var(${t.fonts.body}), system-ui, sans-serif`, "--font-display": `var(${t.fonts.display}), system-ui, sans-serif`, "--focus": t.main } as CSSProperties;
  const solid = { background: t.main, color: "#fff" };
  const outline = { boxShadow: `inset 0 0 0 2px ${t.main}`, color: t.main };

  // A shared product link (#p-<id>) opens that product.
  useEffect(() => {
    const match = /^#p-(.+)$/.exec(location.hash);
    if (match) setOpen(match[1]);
  }, []);
  useEffect(() => { setQty({}); }, [record.version]);
  useEffect(() => { setSplit(50); }, [open]);

  const change = (id: string, by: number) => setQty((q) => ({ ...q, [id]: Math.max(0, Math.min(20, record.products.find((p) => p.id === id)?.quantity ?? 20, (q[id] ?? 0) + by)) }));
  const add = (id: string) => { change(id, 1); setOpen(null); setBagOpen(true); };

  const cta = (
    <div className="flex flex-wrap gap-3">
      <a href="#shop" className={pill} style={template === "bazaar" ? { background: "#fff", color: t.main } : solid}><ShoppingBag />Shop the collection</a>
      {b.whatsapp && <a href={`https://wa.me/91${b.whatsapp}`} target="_blank" rel="noreferrer" className={pill} style={template === "bazaar" ? { boxShadow: "inset 0 0 0 2px #fff", color: "#fff" } : outline}><MessageCircle />Chat on WhatsApp</a>}
    </div>
  );
  const heading = "font-display text-3xl leading-tight sm:text-4xl";

  return (
    <div className="min-h-screen text-ink" style={{ ...brandStyle, background: template === "gallery" ? "#fff" : t.paper }}>
      {b.announcement && <p className="px-4 py-2 text-center text-sm font-medium text-white" style={{ background: t.deep }}>{b.announcement}</p>}
      <header className="sticky top-0 z-30 border-b border-black/10 backdrop-blur" style={{ background: `${template === "gallery" ? "#ffffff" : t.paper}ee` }}>
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <a href="#top" className="flex min-w-0 items-center gap-2.5 font-display text-xl" style={{ color: t.main }}>{buta ? <Buta className="size-6 shrink-0" /> : <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold text-white" style={{ background: t.main }}>{(b.name ?? "S").charAt(0).toUpperCase()}</span>}<span className="truncate">{b.name ?? "Your shop"}</span></a>
          <nav className="ml-auto hidden gap-7 text-sm font-medium md:flex" aria-label="Shop sections">
            <a className="underline-offset-4 hover:underline" href="#shop">Shop</a>{b.story && <a className="underline-offset-4 hover:underline" href="#story">Our story</a>}{record.faq?.length ? <a className="underline-offset-4 hover:underline" href="#faq">Questions</a> : null}<a className="underline-offset-4 hover:underline" href="#visit">Contact</a>
          </nav>
          <button className={`${pill} relative ml-auto min-h-10 shrink-0 px-4 md:ml-0`} style={solid} onClick={() => setBagOpen(true)} aria-label={count > 0 ? `Bag, ${count} items` : "Bag"}>
            <ShoppingBag />Bag
            {count > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-white px-1 text-xs font-bold leading-5 tabular-nums" style={{ color: t.main }}>{count}</span>}
          </button>
        </div>
      </header>

      <div id="top">
        {template === "heritage" && (
          <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.05fr_1fr] md:py-20">
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold" style={{ color: t.accent }}>{buta && <Buta className="size-3.5" />}{[b.city, b.state].filter(Boolean).join(", ") || "Your town"}</p>
              <h1 className="mt-4 text-balance font-display text-4xl leading-[1.08] sm:text-6xl" style={{ color: t.deep }}>{headline}</h1>
              <p className="mt-5 max-w-md text-base leading-relaxed text-black/70">{b.headline ? b.tagline ?? b.description : b.description}</p>
              <div className="mt-8">{cta}</div>
            </div>
            <div className="relative mx-auto w-full max-w-md">
              {/* An arched window, as seen in old market fronts. */}
              <div className="overflow-hidden rounded-t-[999px] rounded-b-2xl border-[10px] bg-white shadow-2xl" style={{ borderColor: t.main }}>
                {cover ? <img src={cover} alt="" className="aspect-[4/5] w-full object-cover" /> : <div className="aspect-[4/5]" style={{ backgroundColor: "#efe8da", backgroundImage: buta ? motifUrl(`${t.main}30`) : undefined }} />}
              </div>
              {record.bannerAi && record.banner && <span className="absolute bottom-4 right-4 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white">AI illustration</span>}
            </div>
          </section>
        )}
        {template === "bazaar" && (
          <section className="relative isolate">
            {cover ? <img src={cover} alt="" className="absolute inset-0 -z-10 size-full object-cover" /> : null}
            <div className="absolute inset-0 -z-10" style={{ background: cover ? `linear-gradient(100deg, ${t.deep}f2 15%, ${t.main}b8 60%, ${t.main}33)` : t.main }} />
            <div className="mx-auto max-w-6xl px-4 py-20 text-white sm:px-6 md:py-28">
              <p className="inline-block rounded-full bg-white/15 px-3 py-1 text-sm font-semibold">{[b.city, b.state].filter(Boolean).join(", ")}</p>
              <h1 className="mt-5 max-w-2xl text-balance font-display text-5xl leading-[1.05] sm:text-7xl">{headline}</h1>
              <p className="mt-5 max-w-lg text-lg text-white/85">{b.headline ? b.tagline ?? b.description : b.description}</p>
              <div className="mt-8">{cta}</div>
              {record.bannerAi && record.banner && <p className="mt-6 text-xs text-white/70">Cover picture is an AI illustration.</p>}
            </div>
          </section>
        )}
        {template === "gallery" && (
          <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <h1 className="max-w-4xl text-balance font-display text-5xl font-medium leading-[1.02] sm:text-7xl">{headline}</h1>
            <p className="mt-5 max-w-xl text-black/65">{b.headline ? b.tagline ?? b.description : b.description}</p>
            <div className="mt-8">{cta}</div>
            <div className="mt-12 grid grid-cols-3 gap-2 sm:gap-4">
              {record.products.slice(0, 3).map((p, i) => <button key={p.id} onClick={() => setOpen(p.id)} className={i === 1 ? "sm:translate-y-6" : ""} aria-label={`View ${p.name}`}><Picture product={p} color={t.main} pattern={buta} className="rounded-xl" /></button>)}
            </div>
          </section>
        )}
      </div>

      {buta && <MotifStrip color={template === "gallery" ? `${t.main}66` : "#fff8ea"} background={template === "gallery" ? undefined : t.main} height={34} />}

      <section id="shop" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className={heading} style={{ color: t.deep }}>The collection</h2>
          {categories.length > 2 && <div className="flex flex-wrap gap-2" role="group" aria-label="Collections">{categories.map((c) => <button key={c} aria-pressed={category === c} onClick={() => setCategory(c)} className="min-h-9 rounded-full border px-4 text-sm font-medium transition-colors" style={category === c ? { background: t.main, color: "#fff", borderColor: t.main } : { borderColor: "#00000026" }}>{c}</button>)}</div>}
        </div>
        {!record.products.length && <p className="mt-6 text-sm text-muted">Products will appear here.</p>}
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-3">
          {shown.map((p) => (
            <li key={p.id} className="group flex flex-col">
              <button className="relative overflow-hidden rounded-2xl bg-white" onClick={() => { setOpen(p.id); }} aria-label={`View ${p.name}`}>
                <Picture product={p} color={t.main} pattern={buta} className="transition duration-500 group-hover:scale-[1.03] motion-reduce:transition-none" />
                {p.aiPhoto && <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-xs font-semibold"><Sparkles className="size-3" />AI-styled photo</span>}
                {!available(p) && <span className="absolute inset-x-0 bottom-0 bg-black/70 py-1.5 text-center text-xs font-semibold text-white">Sold out</span>}
              </button>
              <h3 className="mt-3 text-sm font-semibold sm:text-base">{p.name}</h3>
              <p className="text-sm text-black/60"><span className="text-base font-bold text-ink sm:text-lg">{money(p.price)}</span> / {p.unit}</p>
              {available(p) && stockLine(p) && <p className="text-xs font-semibold" style={{ color: t.accent }}>{stockLine(p)}</p>}
              {available(p)
                ? <button className={`${pill} mt-3 min-h-10 px-4`} style={outline} onClick={() => add(p.id)} aria-label={`Add ${p.name} to bag`}><Plus />Add to bag</button>
                : <p className="mt-3 flex min-h-10 items-center text-sm font-semibold text-muted">Sold out</p>}
            </li>
          ))}
        </ul>
      </section>

      {b.story && (
        <section id="story" className="scroll-mt-20 text-white" style={{ background: t.deep }}>
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-2">
            {record.gallery?.[0] && <img src={record.gallery[0]} alt="" loading="lazy" className="aspect-square w-full rounded-2xl object-cover" />}
            <div className={record.gallery?.[0] ? "" : "md:col-span-2 md:max-w-3xl"}>
              <p className="text-sm font-semibold text-white/70">Our story</p>
              <h2 className={`mt-2 ${heading}`}>{b.tagline ?? b.name}</h2>
              <p className="mt-5 whitespace-pre-line leading-relaxed text-white/85">{b.story}</p>
            </div>
          </div>
        </section>
      )}

      {(record.gallery?.length ?? 0) > 1 && (
        <section aria-label="Gallery" className="mx-auto grid max-w-6xl gap-4 px-4 pt-16 sm:grid-cols-2 sm:px-6">
          {record.gallery!.slice(1).map((src) => <img key={src} src={src} alt="" loading="lazy" className="aspect-[3/2] w-full rounded-2xl object-cover" />)}
        </section>
      )}
      {record.galleryAi && record.gallery?.length ? <p className="mx-auto max-w-6xl px-4 pt-2 text-right text-xs text-muted sm:px-6">Scene pictures are AI illustrations.</p> : null}

      <section aria-label="How to order" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className={heading} style={{ color: t.deep }}>How to order</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {[["Choose", "Add the pieces you like to your bag."], ["Send", "Send the order to us on WhatsApp in one tap."], ["Confirm", "We confirm stock, delivery and payment with you directly."]].map(([title, text], i) => (
            <li key={title} className="rounded-2xl border border-black/10 bg-white p-6"><span className="grid size-9 place-items-center rounded-full font-display text-lg text-white" style={{ background: t.accent }}>{i + 1}</span><h3 className="mt-4 font-semibold">{title}</h3><p className="mt-1 text-sm text-muted">{text}</p></li>
          ))}
        </ol>
      </section>

      {record.faq?.length ? (
        <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 pb-16 sm:px-6">
          <h2 className={heading} style={{ color: t.deep }}>Questions</h2>
          <div className="mt-6 divide-y divide-black/10 rounded-2xl border border-black/10 bg-white">
            {record.faq.map((f) => (
              <details key={f.q} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">{f.q}<ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" /></summary>
                <p className="mt-2 text-sm leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      ) : null}

      <section id="visit" className="scroll-mt-20 border-t border-black/10">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:px-6 md:grid-cols-2">
          <div>
            <h2 className={heading} style={{ color: t.deep }}>Visit and contact</h2>
            <p className="mt-4 text-sm">{place}</p>
            {b.hours && <p className="mt-1 text-sm"><b>Hours:</b> {b.hours}</p>}
            {b.deliveryArea && <p className="mt-1 text-sm"><b>Delivery:</b> {b.deliveryArea}</p>}
            <div className="mt-6 flex flex-wrap gap-2">
              {b.whatsapp && <a className={`${pill} min-h-10 px-4`} style={solid} href={`https://wa.me/91${b.whatsapp}`} target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a>}
              {b.whatsapp && <a className={`${pill} min-h-10 px-4 ring-1 ring-inset ring-black/20`} href={`tel:+91${b.whatsapp}`}><Phone />Call</a>}
              <a className={`${pill} min-h-10 px-4 ring-1 ring-inset ring-black/20`} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${b.name ?? ""}, ${place}`)}`} target="_blank" rel="noreferrer"><MapPin />Find on map</a>
            </div>
          </div>
          <div className="rounded-2xl border border-black/10 bg-white p-6 text-sm">
            <p className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-5 shrink-0" style={{ color: preview ? undefined : t.main }} />{preview ? "Preview, not signed yet" : `Signature check passed · version ${record.version}`}</p>
            <p className="mt-2 text-muted">{preview ? "Once published, this website is signed so anyone can check it has not been altered." : "This website's details are unchanged since the platform signed them. Business details are self-declared and not verified."}</p>
            {b.fssaiNumber && <p className="mt-3">FSSAI (self-declared): {b.fssaiNumber}</p>}
            {b.gstin && <p className={b.fssaiNumber ? "" : "mt-3"}>GSTIN (self-declared): {b.gstin}</p>}
            {!preview && <a className="mt-4 inline-block font-semibold underline underline-offset-4" href={`/verify?slug=${record.slug}`}>Check it yourself</a>}
          </div>
        </div>
      </section>

      <footer className="text-white" style={{ background: t.deep }}>
        {buta && <MotifStrip color="#ffffff55" height={26} size={24} />}
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm sm:px-6">
          <p className="font-display text-lg">{b.name}</p>
          <a href="/" className="text-white/75 underline-offset-4 hover:text-white hover:underline">Made with Vyapar Setu</a>
        </div>
      </footer>

      {product && (
        <Dialog open onOpenChange={(next) => { if (!next) setOpen(null); }} title={product.name} layout="wide" style={brandStyle}>
          <div className="grid md:grid-cols-2">
            <div>
              {product.aiPhoto && product.original && product.photo ? (
                <>
                  <Compare real={product.original} ai={product.photo} name={product.name} value={split} onChange={setSplit} />
                  <div className="space-y-2 bg-subtle p-3">
                    <div className="flex gap-1 rounded-full bg-black/5 p-1 text-sm font-semibold">
                      <button aria-pressed={split === 0} className={`flex-1 rounded-full py-1.5 ${split === 0 ? "bg-white shadow-xs" : "text-black/60"}`} onClick={() => setSplit(0)}>AI-styled</button>
                      <button aria-pressed={split === 100} className={`flex-1 rounded-full py-1.5 ${split === 100 ? "bg-white shadow-xs" : "text-black/60"}`} onClick={() => setSplit(100)}>Original photo</button>
                    </div>
                    <p className="text-center text-xs text-muted">Drag the handle to compare with the seller’s original photo.</p>
                  </div>
                </>
              ) : <Picture product={product} color={t.main} pattern={buta} />}
            </div>
            <div className="flex flex-col p-6 sm:p-8">
              {product.category && <p className="text-sm font-semibold" style={{ color: t.accent }}>{product.category}</p>}
              <h3 className="mt-1 pr-8 font-display text-3xl leading-tight">{product.name}</h3>
              <p className="mt-3"><span className="text-2xl font-bold">{money(product.price)}</span> <span className="text-muted">/ {product.unit}</span></p>
              {available(product) && stockLine(product) && <p className="mt-1 text-sm font-semibold" style={{ color: t.accent }}>{stockLine(product)}</p>}
              {product.description && <p className="mt-4 text-sm leading-relaxed text-black/70">{product.description}</p>}
              <div className="mt-auto space-y-2 pt-8">
                {available(product)
                  ? <button className={`${pill} w-full`} style={solid} onClick={() => add(product.id)}><ShoppingBag />Add to bag</button>
                  : <p className="flex min-h-11 items-center justify-center rounded-full bg-subtle text-sm font-semibold text-muted">Sold out</p>}
                {b.whatsapp && <a className={`${pill} w-full ring-1 ring-inset ring-black/20`} target="_blank" rel="noreferrer" href={`https://wa.me/91${b.whatsapp}?text=${encodeURIComponent(`Hello ${b.name}, I have a question about ${product.name} (${money(product.price)}).`)}`}><MessageCircle />Ask on WhatsApp</a>}
              </div>
            </div>
          </div>
        </Dialog>
      )}
      {bagOpen && <Bag record={record} qty={qty} change={change} clear={() => setQty({})} close={() => setBagOpen(false)} preview={preview} online={online} sample={sample} color={t.main} style={brandStyle} />}
    </div>
  );
}

function Picture({ product, color, pattern, className = "" }: { product: Product; color: string; pattern: boolean; className?: string }) {
  return product.photo
    ? <img src={product.photo} alt={product.name} loading="lazy" className={`aspect-square w-full object-cover ${className}`} />
    : <div className={`grid aspect-square w-full place-items-center p-4 text-center font-display text-xl ${className}`} style={{ backgroundColor: "#efe8da", backgroundImage: pattern ? motifUrl(`${color}1f`) : undefined, color }}>{product.name}</div>;
}
