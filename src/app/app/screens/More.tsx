"use client";

import { useState } from "react";
import { CopyButton, Header, post, type PanelProps } from "../shared";

const STATUS = {
  have: ["Done", "bg-green-100 text-green-900"], action: ["To do", "bg-red-100 text-red-900"],
  optional: ["Optional", "bg-blue-100 text-blue-900"], confirm: ["Needs confirmation", "bg-amber-100 text-amber-900"],
} as const;

export function Compliance({ data, go }: PanelProps) {
  return (
    <>
      <Header title="Compliance and government">Fixed rules reviewed {data.rulesReviewed}, each with its source. This is guidance, not legal or tax advice. Confirm on the official source.</Header>
      <div className="grid gap-3 lg:grid-cols-2">
        {data.checklist.map((item) => (
          <article key={item.id} className="card">
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS[item.status][1]}`}>{STATUS[item.status][0]}</span>
            <h2 className="mt-2 font-semibold">{item.title}</h2>
            <p className="mt-1 text-sm text-muted">{item.why}</p>
            <a className="mt-2 inline-block text-sm font-semibold text-deep underline" href={item.source.url} target="_blank" rel="noreferrer">{item.source.label}</a>
          </article>
        ))}
      </div>
      <button className="btn-quiet mt-4" onClick={() => go("connections")}>Open government portals and schemes</button>
    </>
  );
}

const DOCS = [
  ["pricelist", "Price list", "An A4 sheet with your products, prices and website QR code.", true],
  ["card", "Counter QR card", "A stand card so walk-in customers can open your shop on their phone.", true],
  ["profile", "Business profile", "Your details on one page for a bank, an adviser or a registration desk. Includes private details.", false],
] as const;

export function Documents({ data, go }: PanelProps) {
  return (
    <>
      <Header title="Documents">Made from your record. Open one, then print or save as PDF. These are your own papers, not government forms or certificates.</Header>
      <div className="grid gap-3 md:grid-cols-3">
        {DOCS.map(([id, name, what, needsSite]) => (
          <article key={id} className="card flex flex-col"><h2 className="font-semibold">{name}</h2><p className="mt-1 flex-1 text-sm text-muted">{what}</p>
            {needsSite && !data.published ? <p className="mt-3 text-xs text-muted">Publish your website first.</p> : <a className="btn mt-3" href={`/app/print?doc=${id}`} target="_blank">Open</a>}</article>
        ))}
      </div>
      <button className="btn-quiet mt-4" onClick={() => go("orders")}>Order slips are under Orders</button>
    </>
  );
}

export function DataScreen({ data, call }: PanelProps) {
  const [key, setKey] = useState("");
  const [restore, setRestore] = useState("");
  const [note, setNote] = useState("");
  async function session<T>(payload: object): Promise<T | null> {
    setNote("");
    try { return await post<T>("/api/session", payload); }
    catch (e) { setNote(e instanceof Error ? e.message : "Could not reach the server."); return null; }
  }
  return (
    <>
      <Header title="Trust and your data">Every applied change is recorded and hash-linked, and your live website is signed.</Header>
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="card">
          <p className={`rounded-xl p-3 text-sm font-medium ${data.ledgerBrokenAt ? "bg-red-100" : "bg-green-50"}`}>{data.ledgerBrokenAt ? `Change log check failed at entry ${data.ledgerBrokenAt}.` : `Change log chain is consistent (${data.ledger.length} applied changes).`}</p>
          <ol className="mt-3 max-h-80 space-y-2 overflow-auto">{[...data.ledger].reverse().map((e) => <li key={e.seq} className="rounded-xl bg-soft p-2 text-xs"><b>#{e.seq}</b> {new Date(e.at).toLocaleString("en-IN")} · applied from {e.source}<br /><code className="break-all text-muted">{e.hash.slice(0, 32)}…</code></li>)}</ol>
          {data.published && <a className="btn-quiet mt-3" href={`/verify?slug=${data.slug}`} target="_blank">Verify my signed website</a>}
        </div>
        <div className="card space-y-3">
          <h2 className="font-semibold">Your data</h2>
          <p className="text-sm text-muted">There are no passwords yet. A recovery key opens this workspace on another device. Anyone who has it can control your shop, so keep it secret.</p>
          {key ? <div className="flex gap-2"><input readOnly className="field font-mono text-xs" aria-label="Recovery key" value={key} /><CopyButton text={key} /></div>
            : <button className="btn-quiet" onClick={async () => setKey((await session<{ key: string }>({ action: "key" }))?.key ?? "")}>Show recovery key</button>}
          <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (await session({ action: "restore", key: restore })) location.reload(); }}>
            <input className="field text-xs" aria-label="Paste a recovery key" placeholder="Paste a recovery key to open that shop" value={restore} onChange={(e) => setRestore(e.target.value)} />
            <button className="btn-quiet" disabled={!restore}>Restore</button>
          </form>
          <div className="flex flex-wrap gap-2 border-t pt-3">
            <a className="btn-quiet" download="my-setu-data.json" href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify({ passport: data.passport, orders: data.orders, ledger: data.ledger, published: data.published }, null, 2))}`}>Download my data</a>
            <button className="btn-quiet text-deep" onClick={async () => {
              if (!window.confirm("Delete this workspace, its website and all its pictures permanently? This cannot be undone.")) return;
              if (await session({ action: "delete", confirm: "DELETE" })) { setKey(""); await call("/api/workspace"); }
            }}>Delete workspace</button>
          </div>
          {note && <p role="alert" className="text-sm text-deep">{note}</p>}
        </div>
      </div>
    </>
  );
}
