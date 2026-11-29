"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";

const PIECES = [["saree", "Saree"], ["dupatta", "Dupatta"], ["stole", "Stole"], ["kurta", "Fabric"], ["bedsheet", "Bedsheet"], ["cushion", "Cushions"]] as const;

export function BeforeAfter() {
  const [piece, setPiece] = useState<string>("saree");
  const [split, setSplit] = useState(50);
  return (
    <div>
      <div className="relative mx-auto aspect-square w-full max-w-xl select-none overflow-hidden rounded-[28px] bg-neutral-800 shadow-2xl">
        <img src={`/demo/pro-${piece}.jpg`} alt={`Studio-style ${piece} picture (AI-styled sample)`} className="absolute inset-0 size-full object-cover" />
        <img src={`/demo/raw-${piece}.jpg`} alt={`Phone-style ${piece} picture (sample)`} className="absolute inset-0 size-full object-cover" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }} />
        <div aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_16px_rgba(0,0,0,0.5)]" style={{ left: `${split}%` }}><span className="absolute left-1/2 top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-sm font-bold text-ink shadow-lg">⇆</span></div>
        <span className="absolute left-3 top-3 rounded-full bg-black/65 px-3 py-1 text-xs font-semibold text-white">Phone photo</span>
        <span className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-ink">AI-styled</span>
        <input type="range" min={0} max={100} value={split} onChange={(e) => setSplit(Number(e.target.value))} aria-label="Slide to compare the phone photo with the studio shot" className="absolute inset-0 size-full cursor-ew-resize opacity-0" />
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {PIECES.map(([key, label]) => (
          <button key={key} aria-pressed={piece === key} onClick={() => { setPiece(key); setSplit(50); }} className={`overflow-hidden rounded-2xl border-2 ${piece === key ? "border-marigold" : "border-transparent opacity-60 hover:opacity-100"}`}>
            <img src={`/demo/pro-${key}.jpg`} alt={label} className="size-14 object-cover sm:size-16" />
          </button>
        ))}
      </div>
    </div>
  );
}

const DESIGNS = [["heritage", "Heritage"], ["bazaar", "Bazaar"], ["gallery", "Gallery"]] as const;
const COLOURS = [["madder", "#8e1f1b"], ["indigo", "#26356b"], ["ink", "#26211f"], ["saffron", "#b4500a"], ["green", "#1f5b43"]] as const;

/** The real storefront component, running inside a phone. */
export function Showroom() {
  const [design, setDesign] = useState("heritage");
  const [colour, setColour] = useState("madder");
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[1fr_auto]">
      <div className="order-2 lg:order-1">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-brand">Try it now</p>
        <h2 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">A complete shop, ready for real buyers</h2>
        <p className="mt-4 max-w-lg text-muted">This phone runs the same storefront your buyers get: collections, product pages, a bag, the original-photo toggle, story, questions and contact. Scroll inside it. Change the design and colour.</p>
        <div className="mt-6 flex flex-wrap gap-2">{DESIGNS.map(([id, label]) => <button key={id} aria-pressed={design === id} onClick={() => setDesign(id)} className={`rounded-full border px-5 py-2 text-sm font-semibold transition ${design === id ? "border-ink bg-ink text-white" : "border-neutral-300"}`}>{label}</button>)}</div>
        <div className="mt-4 flex gap-3">{COLOURS.map(([id, hex]) => <button key={id} aria-label={`${id} colour`} aria-pressed={colour === id} onClick={() => setColour(id)} className={`size-9 rounded-full ring-offset-2 transition ${colour === id ? "ring-2 ring-ink" : "hover:scale-110"}`} style={{ background: hex }} />)}</div>
        <div className="mt-8 flex flex-wrap gap-3"><a href={`/example?design=${design}&colour=${colour}`} target="_blank" className="btn !rounded-full !px-6 !py-3">Open full screen ↗</a><a href="/app" className="btn-quiet !rounded-full !px-6 !py-3">Build yours</a></div>
      </div>
      <div className="order-1 mx-auto rounded-[48px] border border-black/20 bg-ink p-3 shadow-2xl lg:order-2">
        <iframe title="Example shop on a phone" loading="lazy" src={`/example?design=${design}&colour=${colour}`} className="h-[640px] w-[min(340px,calc(100vw-4rem))] rounded-[38px] border-0 bg-white" />
      </div>
    </div>
  );
}
