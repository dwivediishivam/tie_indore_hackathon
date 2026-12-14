/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { SAMPLE_SHOPS } from "@/lib/samples";
import { palette } from "@/lib/themes";

export const metadata: Metadata = { title: "Shops on Vyapar Setu", description: "Small Indian brands, each with a website built in a conversation." };

export default function Shops() {
  return (
    <main className="min-h-screen bg-[#f7f6f2] text-ink">
      <header className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="font-display text-xl">Vyapar <span className="text-brand">Setu</span></Link>
          <Link href="/app" className="btn">Build your shop</Link>
        </div>
        <h1 className="mt-10 font-display text-4xl sm:text-5xl">Shops on Vyapar Setu</h1>
        <p className="mt-3 max-w-2xl text-muted">Small Indian brands, each with its own look and website, built in a conversation. These are sample shops made up for the demo, so ordering is switched off.</p>
      </header>
      <ul className="mx-auto mt-8 grid max-w-6xl gap-5 px-4 pb-16 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
        {SAMPLE_SHOPS.map(({ slug, trade, record }) => {
          const b = record.business;
          const t = palette(b);
          const cover = record.banner ?? record.products.find((p) => p.photo)?.photo;
          return (
            <li key={slug}>
              <Link href={`/shops/${slug}`} className="group flex h-full flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm transition-shadow hover:shadow-md">
                {cover ? <img src={cover} alt="" className="h-44 w-full object-cover" /> : (
                  <div className="flex h-44 items-end p-5 text-white" style={{ background: t.main, ["--font-display" as string]: `var(${t.fonts.display}), system-ui, sans-serif` }}>
                    <p className="font-display text-2xl leading-tight">{b.headline}</p>
                  </div>
                )}
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-semibold">{b.name}</h2>
                    <span className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium" style={{ background: t.paper, color: t.deep }}>{trade}</span>
                  </div>
                  <p className="text-sm text-muted">{[b.city, b.state].filter(Boolean).join(", ")}</p>
                  <p className="mt-3 flex-1 text-sm">{record.products.slice(0, 3).map((p) => p.name).join(" · ")}</p>
                  <p className="mt-3 text-sm font-medium">{record.products.length} products · from ₹{Math.min(...record.products.map((p) => p.price)).toLocaleString("en-IN")}</p>
                </div>
              </Link>
            </li>
          );
        })}
        <li>
          <Link href="/app" className="flex h-full min-h-60 flex-col justify-center rounded-xl border border-dashed border-neutral-300 p-6 text-center transition-colors hover:bg-white">
            <p className="font-display text-2xl">Your shop could be here</p>
            <p className="mt-2 text-sm text-muted">Tell Setu what you sell, in Hindi, Hinglish or English. Your website is ready in minutes.</p>
            <span className="btn mx-auto mt-4">Start in chat</span>
          </Link>
        </li>
      </ul>
    </main>
  );
}
