"use client";

import { ArrowRight, Bot, Circle, CircleCheck, Clapperboard, Download, ExternalLink, Globe, ImagePlus, type LucideIcon, PhoneCall, Search } from "lucide-react";
import { useState } from "react";
import { Badge, Button, buttonClass, Chip, Field, Input, PageHeader, Select } from "@/components/ui";
import { Dialog } from "@/components/ui/dialog";
import { CATEGORIES, type Category } from "@/lib/channels";
import { downloadHref, type PanelProps, type ScreenId } from "../shared";

/** Site icons saved in public/logos; the rest show their initial. */
const LOGOS = new Set(["amazon", "bob", "cashfree", "delhivery", "dodo", "etsy", "flipkart", "fssai", "google-ads", "google-business", "indiahandmade", "indiapost", "jansamarth", "jiomart", "mailchimp", "meesho", "meta", "myntra", "odop", "ondc", "paytm", "phonepe", "razorpay", "shiprocket", "swiggy", "tally", "whatsapp-business", "youtube", "zomato"]);
const PACKS = { csv: "listings.csv", ondc: "catalogue.json", whatsapp: "whatsapp.txt", social: "caption.txt" } as const;
/** These work today through your own accounts, so they are set up on their own screen. */
const WORKS_NOW: Record<string, [string, ScreenId]> = { upi: ["Set up UPI", "orders"], dodo: ["Open chat", "build"], razorpay: ["Add payment page link", "orders"], "whatsapp-business": ["Share on WhatsApp", "marketing"], meta: ["Make posts", "marketing"], amazon: ["Open chat", "build"] };
const PROGRESS: Record<string, string> = { started: "you started", applied: "you applied", done: "you finished" };

export function Connections({ data, busy, call, go }: PanelProps) {
  const [category, setCategory] = useState<Category | "All">("All");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const open = data.channels.find((c) => c.id === openId);
  const list = data.channels.filter((c) => (category === "All" || c.category === category) && c.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <PageHeader title="Apps & services" description="AI services from Vyapar Setu, and the marketplaces, payments, delivery and government services your shop can connect to. Most are coming soon; the ones marked Available work today." />
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 sm:pb-0 lg:flex-1" role="group" aria-label="Categories">
          {(["All", ...CATEGORIES] as const).map((c) => <Chip key={c} className="shrink-0" selected={category === c} onClick={() => setCategory(c)}>{c}</Chip>)}
        </div>
        <span className="relative lg:w-64">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input type="search" className="pl-9" aria-label="Search connectors" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
        </span>
      </div>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((c) => (
          <li key={c.id}>
            <button onClick={() => setOpenId(c.id)} aria-label={`${c.name}, ${WORKS_NOW[c.id] ? "available" : "coming soon"}: details`} className="group flex h-full w-full flex-col rounded-xl border border-line bg-surface p-4 text-left shadow-xs transition-colors hover:border-line-strong sm:p-5">
              <span className="flex w-full items-start gap-3">
                <Logo id={c.id} name={c.name} />
                <span className="min-w-0 flex-1"><span className="block font-semibold leading-6">{c.name}</span><span className="block text-xs text-muted">{c.category}</span></span>
                <ArrowRight className="mt-1 size-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
              </span>
              <span className="mt-3 block text-sm text-muted">{c.what}</span>
              <span className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                {WORKS_NOW[c.id] ? <Badge tone="success" dot>Available</Badge> : <Badge>Coming soon</Badge>}
                {data.progress[c.id] && <span className="text-xs text-muted">{PROGRESS[data.progress[c.id]] ?? data.progress[c.id]}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {open && (
        <Dialog open onOpenChange={(next) => { if (!next) setOpenId(null); }} title={open.name} leading={<Logo id={open.id} name={open.name} />}
          description={WORKS_NOW[open.id] ? "Available today" : "Coming soon"}>
          <p className="text-sm">{open.what}</p>
          <h3 className="mt-5 text-sm font-semibold">What your shop already has for it</h3>
          <ul className="mt-2 space-y-1.5">{open.needs.map((n) => (
            <li key={n.label} className="flex items-center gap-2 text-sm">
              {n.met ? <CircleCheck className="size-4 shrink-0 text-success" /> : <Circle className="size-4 shrink-0 text-faint" />}
              <span className="sr-only">{n.met ? "Ready:" : "Missing:"}</span>{n.label}
            </li>
          ))}</ul>
          {!open.own && <p className="mt-2 text-xs text-muted">This is not the service&apos;s official eligibility list. Read its requirements on its own site.</p>}
          <h3 className="mt-5 text-sm font-semibold">{open.own ? "What it will use from your shop" : "What it will share when connected"}</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm marker:text-faint">{open.shares.map((s) => <li key={s}>{s}</li>)}</ul>
          <div className="mt-6 flex flex-wrap gap-2">
            {WORKS_NOW[open.id] && <Button variant="primary" onClick={() => go(WORKS_NOW[open.id][1])}>{WORKS_NOW[open.id][0]}<ArrowRight /></Button>}
            {!open.own && <a className={buttonClass()} href={open.url} target="_blank" rel="noreferrer"><ExternalLink />Open official site</a>}
            {open.pack && data.exports?.[open.pack] && <a className={buttonClass()} download={PACKS[open.pack]} href={downloadHref(data.exports[open.pack]!)}><Download />Download product file</a>}
          </div>
          {open.own ? <p className="mt-5 border-t border-line pt-5 text-sm text-muted">Built by Vyapar Setu. It will appear here, ready to switch on, when it launches.</p> : <Field label="My progress" className="mt-5 border-t border-line pt-5">
            <Select className="w-48" aria-label={`My progress with ${open.name}`} disabled={busy} value={data.progress[open.id] ?? ""} onChange={(e) => call("/api/progress", { channelId: open.id, value: e.target.value || null })}>
              <option value="">Not started</option><option value="started">I started</option><option value="applied">I applied</option><option value="done">I finished</option>
            </Select>
          </Field>}
        </Dialog>
      )}
    </>
  );
}

const OWN_ICONS: Record<string, LucideIcon> = { "website-assistant": Bot, "call-assistant": PhoneCall, "photo-generator": ImagePlus, "video-generator": Clapperboard, "global-number": Globe };

function Logo({ id, name }: { id: string; name: string }) {
  const Icon = OWN_ICONS[id];
  if (Icon) return <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand text-white"><Icon className="size-5" /></span>;
  /* eslint-disable-next-line @next/next/no-img-element */
  if (LOGOS.has(id)) return <img src={`/logos/${id}.png`} alt="" className="size-10 shrink-0 rounded-lg border border-line bg-white object-contain p-1" />;
  return <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-soft text-sm font-semibold text-deep">{name.replace(/[^A-Za-z ]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase()}</span>;
}
