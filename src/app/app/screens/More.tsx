"use client";

import { useState } from "react";
import { CopyButton, Header, post, type PanelProps } from "../shared";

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
      <Header title="Your data">Your recovery key, a copy of your data, and a fresh start.</Header>
      <div className="card max-w-2xl space-y-3">
        <p className="text-sm text-muted">Your recovery key opens this shop on another device. Anyone with it controls your shop, so keep it secret.</p>
        {key ? <div className="flex gap-2"><input readOnly className="field font-mono text-xs" aria-label="Recovery key" value={key} /><CopyButton text={key} /></div>
          : <button className="btn-quiet" onClick={async () => setKey((await session<{ key: string }>({ action: "key" }))?.key ?? "")}>Show recovery key</button>}
        <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (await session({ action: "restore", key: restore })) location.reload(); }}>
          <input className="field text-xs" aria-label="Paste a recovery key" placeholder="Paste a recovery key to open that shop" value={restore} onChange={(e) => setRestore(e.target.value)} />
          <button className="btn-quiet" disabled={!restore}>Restore</button>
        </form>
        <div className="flex flex-wrap gap-2 border-t pt-3">
          <a className="btn-quiet" download="my-shop-data.json" href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify({ passport: data.passport, orders: data.orders, ledger: data.ledger, published: data.published }, null, 2))}`}>Download my data</a>
          <button className="btn-quiet text-deep" onClick={async () => {
            if (!window.confirm("Delete this shop, its website and all its pictures? This cannot be undone.")) return;
            if (await session({ action: "delete", confirm: "DELETE" })) { setKey(""); await call("/api/workspace"); }
          }}>Delete shop and start over</button>
        </div>
        {note && <p role="alert" className="text-sm text-deep">{note}</p>}
      </div>
    </>
  );
}
