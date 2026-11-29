"use client";

import { useState } from "react";
import { shareLinks } from "@/lib/exports";
import { Chip } from "@/components/Chip";
import { CopyButton, Export, type PanelProps } from "./shared";

const STATUS = {
  have: ["Done", "bg-green-100 text-green-900"], action: ["To do", "bg-red-100 text-red-900"],
  optional: ["Optional", "bg-blue-100 text-blue-900"], confirm: ["Needs confirmation", "bg-amber-100 text-amber-900"],
} as const;

export function ChecklistPanel({ data }: PanelProps) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted">Fixed rules, reviewed {data.rulesReviewed}. Guidance only, not legal advice. Confirm on the official source.</p>
      {data.checklist.map((item) => (
        <article key={item.id} className="rounded-xl border border-neutral-200 p-3">
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS[item.status][1]}`}>{STATUS[item.status][0]}</span>
          <h3 className="mt-2 text-sm font-semibold">{item.title}</h3>
          <p className="mt-1 text-sm text-muted">{item.why}</p>
          <a className="mt-1 inline-block text-sm text-deep underline" href={item.source.url} target="_blank" rel="noreferrer">{item.source.label}</a>
        </article>
      ))}
    </div>
  );
}

export function SharePanel({ data }: PanelProps) {
  if (!data.exports) return <p className="text-sm text-muted">Publish your store to create share messages and files.</p>;
  return (
    <div className="space-y-4">
      <div className="rounded-xl border p-3 text-sm"><Chip kind="LIVE" /> <b>Storefront</b><br /><a className="break-all text-deep underline" href={`/s/${data.slug}`} target="_blank">{data.storeUrl}</a></div>
      <div className="rounded-xl border p-3">
        <h3 className="text-sm font-semibold">Share your store</h3>
        <p className="text-xs text-muted">Opens each app&apos;s own share screen. You check and post it; nothing is sent for you. Some apps show only the link.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {shareLinks(data.exports.social, data.storeUrl).map(([name, href]) => <a key={name} className="btn-quiet text-xs" href={href} target="_blank" rel="noreferrer">{name}</a>)}
          <button className="btn-quiet text-xs" onClick={() => { if (navigator.share) void navigator.share({ text: data.exports!.social }).catch(() => {}); else void navigator.clipboard.writeText(data.exports!.social); }}>More apps</button>
        </div>
      </div>
      <Export title="Hindi message" text={data.exports.hindi} link={`https://wa.me/?text=${encodeURIComponent(data.exports.hindi)}`} />
      <Export title="WhatsApp message" text={data.exports.whatsapp} link={`https://wa.me/?text=${encodeURIComponent(data.exports.whatsapp)}`} />
      <Export title="Social caption" text={data.exports.social} />
      <Export title="ONDC-style catalogue (illustrative, not connected)" text={data.exports.ondc} file="catalogue.json" />
      <Export title="Marketplace listing sheet" text={data.exports.csv} file="listings.csv" />
    </div>
  );
}

export function ActivityPanel({ data, call }: PanelProps) {
  const [key, setKey] = useState("");
  const [restore, setRestore] = useState("");
  const [note, setNote] = useState("");
  async function session(payload: object) {
    setNote("");
    try {
      const res = await fetch("/api/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const json = await res.json();
      if (!res.ok) { setNote(json.error); return null; }
      return json;
    } catch { setNote("Could not reach the server."); return null; }
  }
  return (
    <div className="space-y-4">
      <p className={`rounded-xl p-3 text-sm ${data.ledgerBrokenAt ? "bg-red-100" : "bg-green-50"}`}>
        {data.ledgerBrokenAt ? `Change log check failed at entry ${data.ledgerBrokenAt}.` : `Change log chain is consistent (${data.ledger.length} approved changes).`}
      </p>
      <ol className="max-h-72 space-y-2 overflow-auto">
        {[...data.ledger].reverse().map((e) => (
          <li key={e.seq} className="rounded-xl bg-soft p-2 text-xs">
            <b>#{e.seq}</b> {new Date(e.at).toLocaleString("en-IN")} · approved from {e.source}<br />
            <code className="break-all text-muted">{e.hash.slice(0, 32)}…</code>
          </li>
        ))}
      </ol>
      <div className="space-y-2 rounded-xl border p-3">
        <h3 className="text-sm font-semibold">Your data</h3>
        <p className="text-xs text-muted">There are no accounts yet. A recovery key opens this workspace on another device. Anyone who has it can control your store, so keep it secret.</p>
        {key ? <div className="flex gap-2"><input readOnly className="field font-mono text-xs" aria-label="Recovery key" value={key} /><CopyButton text={key} /></div>
          : <button className="btn-quiet text-xs" onClick={async () => setKey((await session({ action: "key" }))?.key ?? "")}>Show recovery key</button>}
        <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (await session({ action: "restore", key: restore })) location.reload(); }}>
          <input className="field text-xs" aria-label="Paste a recovery key" placeholder="Paste a recovery key to open that workspace" value={restore} onChange={(e) => setRestore(e.target.value)} />
          <button className="btn-quiet text-xs" disabled={!restore}>Restore</button>
        </form>
        <div className="flex gap-2">
          <a className="btn-quiet text-xs" download="my-setu-data.json" href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify({ passport: data.passport, orders: data.orders, ledger: data.ledger, published: data.published }, null, 2))}`}>Download my data</a>
          <button className="btn-quiet text-xs text-deep" onClick={async () => {
            if (!window.confirm("Delete this workspace and its store permanently? This cannot be undone.")) return;
            if (await session({ action: "delete", confirm: "DELETE" })) { setKey(""); await call("/api/workspace"); }
          }}>Delete workspace</button>
        </div>
        {note && <p role="alert" className="text-sm text-deep">{note}</p>}
      </div>
    </div>
  );
}
