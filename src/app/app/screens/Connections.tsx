"use client";

import { useEffect, useState } from "react";
import { CATEGORIES, type Category } from "@/lib/channels";
import { downloadHref, Header, type PanelProps, type ScreenId } from "../shared";

/** Site icons saved in public/logos; the rest show their initial. */
const LOGOS = new Set(["amazon", "bob", "cashfree", "delhivery", "etsy", "flipkart", "fssai", "google-ads", "google-business", "indiahandmade", "indiapost", "jansamarth", "jiomart", "mailchimp", "meesho", "meta", "myntra", "odop", "ondc", "paytm", "phonepe", "razorpay", "shiprocket", "swiggy", "tally", "whatsapp-business", "youtube", "zomato"]);
const PACKS = { csv: "listings.csv", ondc: "catalogue.json", whatsapp: "whatsapp.txt", social: "caption.txt" } as const;
/** These work today through your own accounts, so they are set up on their own screen. */
const WORKS_NOW: Record<string, [string, ScreenId]> = { upi: ["Set up UPI", "orders"], razorpay: ["Add payment page link", "orders"], "whatsapp-business": ["Share on WhatsApp", "marketing"], meta: ["Make posts", "marketing"], amazon: ["Open chat", "build"] };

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
      <Header title="Connectors">Marketplaces, payments, delivery and government services your shop can connect to. Most are coming soon; the ones marked Available work today.</Header>
      <div className="mt-3 flex flex-wrap gap-2">
        {(["All", ...CATEGORIES] as const).map((c) => <button key={c} aria-pressed={category === c} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${category === c ? "border-ink bg-ink text-white" : "border-neutral-300 bg-white"}`} onClick={() => setCategory(c)}>{c}</button>)}
        <input className="field ml-auto w-full sm:w-52" aria-label="Search connectors" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((c) => {
          return (
            <li key={c.id} className="card flex flex-col">
              <div className="flex items-start gap-3">
                <Logo id={c.id} name={c.name} />
                <div className="min-w-0"><h3 className="font-semibold leading-tight">{c.name}</h3><p className="text-xs text-muted">{c.category}</p></div>
              </div>
              <p className="mt-2 text-sm text-muted">{c.what}</p>
              <div className="mt-auto flex items-center justify-between pt-3">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${WORKS_NOW[c.id] ? "bg-green-50 text-green-800" : "bg-soft text-muted"}`}>{WORKS_NOW[c.id] ? "Available" : "Coming soon"}{data.progress[c.id] ? ` · you ${data.progress[c.id] === "done" ? "finished" : data.progress[c.id]}` : ""}</span>
                <button className="btn-quiet text-xs" onClick={() => setOpenId(c.id)}>Details</button>
              </div>
            </li>
          );
        })}
      </ul>

      {open && (
        <div className="fixed inset-0 z-50 flex overflow-y-auto bg-black/50 p-3" onClick={() => setOpenId(null)}>
          <div role="dialog" aria-label={`Connect ${open.name}`} className="m-auto h-fit shrink-0 w-full max-w-lg rounded-3xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-3"><Logo id={open.id} name={open.name} /><div className="min-w-0 flex-1"><h2 className="font-display text-2xl font-semibold">{open.name}</h2><p className="text-sm text-muted">{WORKS_NOW[open.id] ? "Available today" : "Coming soon"} · {open.what}</p></div><button className="btn-quiet text-xs" onClick={() => setOpenId(null)}>Close</button></div>
            <h3 className="mt-4 text-sm font-semibold">What your shop already has for it</h3>
            <ul className="mt-1 space-y-1">{open.needs.map((n) => <li key={n.label} className="text-sm">{n.met ? "✓" : "○"} {n.label}</li>)}</ul>
            <p className="mt-1 text-xs text-muted">This is not the service&apos;s official eligibility list. Read its requirements on its own site.</p>
            <h3 className="mt-3 text-sm font-semibold">What it will share when connected</h3>
            <ul className="mt-1 list-disc pl-5 text-sm">{open.shares.map((s) => <li key={s}>{s}</li>)}</ul>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <a className="btn-quiet text-xs" href={open.url} target="_blank" rel="noreferrer">Open official site ↗</a>
              {open.pack && data.exports?.[open.pack] && <><a className="btn-quiet text-xs" download={PACKS[open.pack]} href={downloadHref(data.exports[open.pack]!)}>Download product file</a></>}
              {WORKS_NOW[open.id] && <button className="btn text-xs" onClick={() => go(WORKS_NOW[open.id][1])}>{WORKS_NOW[open.id][0]}</button>}
            </div>
            <label className="mt-3 flex items-center gap-2 text-sm">My own progress
              <select className="field w-auto py-1 text-xs" aria-label={`My progress with ${open.name}`} disabled={busy} value={data.progress[open.id] ?? ""} onChange={(e) => call("/api/progress", { channelId: open.id, value: e.target.value || null })}>
                <option value="">Not started</option><option value="started">I started</option><option value="applied">I applied</option><option value="done">I finished</option>
              </select>
            </label>
          </div>
        </div>
      )}
    </>
  );
}

function Logo({ id, name }: { id: string; name: string }) {
  /* eslint-disable-next-line @next/next/no-img-element */
  if (LOGOS.has(id)) return <img src={`/logos/${id}.png`} alt="" className="size-10 shrink-0 rounded-lg border border-neutral-200 bg-white object-contain p-1" />;
  return <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-lg bg-soft text-sm font-semibold text-deep">{name.replace(/[^A-Za-z ]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase()}</span>;
}
