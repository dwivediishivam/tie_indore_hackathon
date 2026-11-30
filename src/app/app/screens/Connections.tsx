"use client";

import { useEffect, useState } from "react";
import { Chip } from "@/components/Chip";
import { CATEGORIES, type Category } from "@/lib/channels";
import { downloadHref, Header, type PanelProps, type ScreenId } from "../shared";

const PACKS = { csv: "listings.csv", ondc: "catalogue.json", whatsapp: "whatsapp.txt", social: "caption.txt" } as const;
/** These work today through your own accounts, so they are set up on their own screen. */
const WORKS_NOW: Record<string, [string, ScreenId]> = { upi: ["Set up UPI", "money"], razorpay: ["Add payment page link", "money"], "whatsapp-business": ["Share on WhatsApp", "marketing"], meta: ["Make posts", "marketing"] };

export function Connections({ data, busy, call, go }: PanelProps) {
  const [category, setCategory] = useState<Category | "All">("All");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const open = data.channels.find((c) => c.id === openId);
  const list = data.channels.filter((c) => (category === "All" || c.category === category) && c.name.toLowerCase().includes(search.toLowerCase()));
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenId(null);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <Header title="Connections">{data.channels.length} places your shop can grow into. See what your record has ready for each one.</Header>
      <p className="rounded-2xl bg-amber-50 p-3 text-sm"><b>These connectors are placeholders.</b> “Sandbox” shows how a connection will work: no data is sent and no account is created. UPI links, your payment page and share buttons work today. To sell or apply, use each official site.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {(["All", ...CATEGORIES] as const).map((c) => <button key={c} aria-pressed={category === c} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${category === c ? "border-ink bg-ink text-white" : "border-neutral-300 bg-white"}`} onClick={() => setCategory(c)}>{c}</button>)}
        <input className="field ml-auto w-full sm:w-52" aria-label="Search connections" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((c) => {
          const ready = c.needs.filter((n) => n.met).length;
          return (
            <li key={c.id} className="card flex flex-col">
              <div className="flex items-start gap-3">
                <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-soft font-display text-lg font-semibold text-deep">{c.name[0]}</span>
                <div className="min-w-0"><h3 className="font-semibold leading-tight">{c.name}</h3><p className="text-xs text-muted">{c.category}</p></div>
                {data.sandbox[c.id] && <span className="ml-auto shrink-0 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-900">SANDBOX ON</span>}
              </div>
              <p className="mt-2 text-sm text-muted">{c.what}</p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full bg-green-600" style={{ width: `${(ready / c.needs.length) * 100}%` }} /></div>
              <div className="mt-auto flex items-center justify-between pt-3"><span className="text-xs font-medium">{ready}/{c.needs.length} ready{data.progress[c.id] ? ` · you ${data.progress[c.id] === "done" ? "finished" : data.progress[c.id]}` : ""}</span><button className="btn-quiet text-xs" onClick={() => setOpenId(c.id)}>{data.sandbox[c.id] ? "Manage" : "Connect"}</button></div>
            </li>
          );
        })}
      </ul>

      {open && (
        <div className="fixed inset-0 z-50 flex overflow-y-auto bg-black/50 p-3" onClick={() => setOpenId(null)}>
          <div role="dialog" aria-label={`Connect ${open.name}`} className="m-auto h-fit shrink-0 w-full max-w-lg rounded-3xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3"><div><h2 className="font-display text-2xl font-semibold">{open.name}</h2><p className="text-sm text-muted">{open.what}</p></div><button className="btn-quiet text-xs" onClick={() => setOpenId(null)}>Close</button></div>
            <h3 className="mt-4 text-sm font-semibold">What your record has ready</h3>
            <ul className="mt-1 space-y-1">{open.needs.map((n) => <li key={n.label} className="text-sm">{n.met ? "✓" : "○"} {n.label}</li>)}</ul>
            <p className="mt-1 text-xs text-muted">This is not the service&apos;s official eligibility list. Read its requirements on its own site.</p>
            <h3 className="mt-3 text-sm font-semibold">What a live connection would share</h3>
            <ul className="mt-1 list-disc pl-5 text-sm">{open.shares.map((s) => <li key={s}>{s}</li>)}</ul>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <a className="btn-quiet text-xs" href={open.url} target="_blank" rel="noreferrer">Open official site ↗</a>
              {open.pack && data.exports?.[open.pack] && <><a className="btn-quiet text-xs" download={PACKS[open.pack]} href={downloadHref(data.exports[open.pack]!)}>Download file</a><Chip kind="EXPORT" /></>}
              {WORKS_NOW[open.id] && <button className="btn text-xs" onClick={() => go(WORKS_NOW[open.id][1])}>{WORKS_NOW[open.id][0]}</button>}
            </div>
            <label className="mt-3 flex items-center gap-2 text-sm">My own progress
              <select className="field w-auto py-1 text-xs" aria-label={`My progress with ${open.name}`} disabled={busy} value={data.progress[open.id] ?? ""} onChange={(e) => call("/api/progress", { channelId: open.id, value: e.target.value || null })}>
                <option value="">Not started</option><option value="started">I started</option><option value="applied">I applied</option><option value="done">I finished</option>
              </select>
            </label>
            <div className="mt-4 rounded-2xl border border-dashed border-violet-300 bg-violet-50 p-3">
              <p className="text-sm font-semibold">Sandbox connector (placeholder)</p>
              <p className="text-xs text-muted">Nothing is sent to {open.name}. No login or key is asked for.</p>
              <button className={`mt-2 ${data.sandbox[open.id] ? "btn-quiet" : "btn"}`} disabled={busy} onClick={() => call("/api/connect", { channelId: open.id, on: !data.sandbox[open.id] })}>{data.sandbox[open.id] ? "Turn sandbox off" : "Turn on sandbox"}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
