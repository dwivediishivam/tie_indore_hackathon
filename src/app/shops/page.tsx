/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { buttonClass } from "@/components/ui";
import { SAMPLE_SHOPS } from "@/lib/samples";
import { palette } from "@/lib/themes";

export const metadata: Metadata = { title: "Shops on Vyapar Setu", description: "Small Indian brands, each with a website built in a conversation." };

export default function Shops() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <PublicHeader links={[["/shops", "Shops"], ["/example", "Example shop"], ["/verify", "Verify a shop"]]} />
      <main className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <h1 className="mt-12 font-display text-4xl leading-tight sm:text-5xl">Shops on Vyapar Setu</h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted">Small Indian brands, each with its own look and website, built in a conversation. These are sample shops made up for the demo. You can try Pay online in test mode: no real money moves.</p>
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SAMPLE_SHOPS.map(({ slug, trade, record }) => {
            const b = record.business;
            const t = palette(b);
            const cover = record.banner ?? record.products.find((p) => p.photo)?.photo;
            return (
              <li key={slug}>
                <Link href={`/shops/${slug}`} className="group flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-xs transition-shadow hover:shadow-md">
                  <div className="relative h-48 overflow-hidden" style={{ background: t.main, ["--font-display" as string]: `var(${t.fonts.display}), system-ui, sans-serif` }}>
                    {cover ? <img src={cover} alt="" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none" /> : (
                      <p className="absolute inset-x-5 bottom-5 font-display text-2xl leading-tight text-white">{b.headline}</p>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-semibold leading-6">{b.name}</h2>
                      <span className="inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs font-medium" style={{ background: t.paper, color: t.deep, boxShadow: `inset 0 0 0 1px ${t.deep}22` }}>{trade}</span>
                    </div>
                    <p className="text-sm text-muted">{[b.city, b.state].filter(Boolean).join(", ")}</p>
                    <p className="mt-3 flex-1 text-sm">{record.products.slice(0, 3).map((p) => p.name).join(" · ")}</p>
                    <p className="mt-4 flex items-center justify-between border-t border-line pt-4 text-sm font-medium">
                      <span>{record.products.length} products · from ₹{Math.min(...record.products.map((p) => p.price)).toLocaleString("en-IN")}</span>
                      <ArrowRight className="size-4 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
          <li>
            <Link href="/app" className="group flex h-full min-h-72 flex-col items-center justify-center rounded-xl border border-dashed border-line-strong p-6 text-center transition-colors hover:bg-surface">
              <p className="font-display text-2xl">Your shop could be here</p>
              <p className="mt-2 max-w-xs text-sm text-muted">Tell Setu what you sell, in Hindi, Hinglish or English. Your website is ready in minutes.</p>
              <span className={buttonClass({ variant: "primary", className: "mt-5" })}><MessageCircle />Start in chat</span>
            </Link>
          </li>
        </ul>
      </main>
    </div>
  );
}
