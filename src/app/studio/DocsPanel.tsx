"use client";

import type { PanelProps } from "./shared";

const DOCS = [
  ["pricelist", "Price list", "A4 sheet with your products, prices and store QR code.", true],
  ["card", "Counter QR card", "A stand card so walk-in customers can open your store.", true],
  ["profile", "Business profile", "Your details on one page, to carry to a bank, an adviser or a registration desk. Includes private details.", false],
] as const;

export function DocsPanel({ data }: PanelProps) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted">Made from your record. Open one, then choose Print or Save as PDF. These are your own papers, not government forms or certificates.</p>
      {DOCS.map(([id, name, what, needsStore]) => (
        <article key={id} className="flex items-center justify-between gap-3 rounded-xl border p-3">
          <div><h3 className="text-sm font-semibold">{name}</h3><p className="text-sm text-muted">{what}</p></div>
          {needsStore && !data.published ? <span className="shrink-0 text-xs text-muted">Publish first</span>
            : <a className="btn-quiet shrink-0 text-xs" href={`/studio/print?doc=${id}`} target="_blank">Open</a>}
        </article>
      ))}
      <p className="text-xs text-muted">Order slips are under Orders.</p>
    </div>
  );
}
