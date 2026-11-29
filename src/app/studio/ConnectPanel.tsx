"use client";

import { useState } from "react";
import { Chip } from "@/components/Chip";
import type { Category } from "@/lib/channels";
import { downloadHref, type PanelProps } from "./shared";

const CATEGORIES: Category[] = ["Sell online", "Market", "Take payments", "Government", "Finance and banks"];
const PACKS = { csv: "listings.csv", ondc: "catalogue.json", whatsapp: "whatsapp.txt", social: "caption.txt" } as const;

export function ConnectPanel({ data, busy, call }: PanelProps) {
  const [category, setCategory] = useState<Category>("Sell online");
  return (
    <div className="space-y-3">
      <p className="rounded-xl bg-amber-50 p-3 text-xs"><b>Nothing here is connected automatically.</b> Setu shows what your record has ready, prepares files and links to each service. Check each service&apos;s own requirements, then apply there yourself. Progress marks are your private notes.</p>
      <div className="flex flex-wrap gap-2">{CATEGORIES.map((c) => <button key={c} aria-pressed={category === c} className={`rounded-full border px-3 py-1 text-xs font-medium ${category === c ? "border-ink bg-ink text-white" : "border-neutral-300"}`} onClick={() => setCategory(c)}>{c}</button>)}</div>
      {data.channels.filter((c) => c.category === category).map((c) => {
        const ready = c.needs.filter((n) => n.met).length;
        const pack = c.pack && data.exports?.[c.pack];
        return (
          <article key={c.id} className="rounded-xl border p-3">
            <div className="flex items-start justify-between gap-2"><h3 className="text-sm font-semibold">{c.name}</h3><span className="shrink-0 text-xs font-medium">{ready}/{c.needs.length} ready</span></div>
            <p className="text-sm text-muted">{c.what}</p>
            <ul className="mt-2 flex flex-wrap gap-1">{c.needs.map((n) => <li key={n.label} className={`rounded-full px-2 py-0.5 text-[11px] ${n.met ? "bg-green-100 text-green-900" : "bg-neutral-100 text-neutral-700"}`}>{n.met ? "✓" : "Missing:"} {n.label}</li>)}</ul>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <a className="btn-quiet text-xs" href={c.url} target="_blank" rel="noreferrer">Open official site ↗</a>
              {pack && <><a className="btn-quiet text-xs" download={PACKS[c.pack!]} href={downloadHref(pack)}>Download file</a><Chip kind="EXPORT" /></>}
              <select className="field ml-auto w-auto py-1 text-xs" aria-label={`My progress with ${c.name}`} disabled={busy} value={data.progress[c.id] ?? ""} onChange={(e) => call("/api/progress", { channelId: c.id, value: e.target.value || null })}>
                <option value="">Not started</option><option value="started">I started</option><option value="applied">I applied</option><option value="done">I finished</option>
              </select>
            </div>
          </article>
        );
      })}
    </div>
  );
}
