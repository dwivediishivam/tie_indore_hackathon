"use client";

import { Download, KeyRound, RotateCcw, Trash } from "lucide-react";
import { useState } from "react";
import { Alert, Button, buttonClass, Card, CardHeader, Field, Input, PageHeader } from "@/components/ui";
import { CopyButton, post, type PanelProps } from "../shared";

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
    <div className="max-w-2xl">
      <PageHeader title="Your data" description="Your recovery key, a copy of your data, and a fresh start." />
      {note && <Alert className="mb-4">{note}</Alert>}
      <div className="space-y-6">
        <Card>
          <CardHeader title="Recovery key" description="It opens this shop on another device. Anyone with it controls your shop, so keep it secret." />
          {key ? <div className="flex gap-2"><Input readOnly className="font-mono text-xs" aria-label="Recovery key" value={key} /><CopyButton text={key} /></div>
            : <Button onClick={async () => setKey((await session<{ key: string }>({ action: "key" }))?.key ?? "")}><KeyRound />Show recovery key</Button>}
          <form className="mt-5 flex flex-wrap items-end gap-2 border-t border-line pt-5" onSubmit={async (e) => { e.preventDefault(); if (await session({ action: "restore", key: restore })) location.reload(); }}>
            <Field label="Paste a recovery key" className="min-w-0 flex-1">
              <Input className="font-mono text-xs" aria-label="Paste a recovery key" value={restore} onChange={(e) => setRestore(e.target.value)} />
            </Field>
            <Button disabled={!restore}>Restore</Button>
          </form>
          <p className="mt-1.5 text-xs text-muted">Opens the shop that key belongs to on this device, in place of this one.</p>
        </Card>
        <Card>
          <CardHeader title="Download your data" description="Your shop record, orders, change book and website, as one JSON file." />
          <a className={buttonClass()} download="my-shop-data.json" href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify({ passport: data.passport, orders: data.orders, ledger: data.ledger, published: data.published }, null, 2))}`}><Download />Download my data</a>
        </Card>
        <Card>
          <CardHeader title="Start over" description="Empties this shop: details, products, website, orders, chat and pictures. You keep the same account and recovery key." />
          <Button onClick={async () => {
            if (!window.confirm("Empty this shop and start from a blank page? Its details, products, website, orders, chat and pictures will be removed. This cannot be undone.")) return;
            if (await session({ action: "reset", confirm: "RESET" })) await call("/api/workspace");
          }}><RotateCcw />Start over with a blank shop</Button>
        </Card>
        <Card>
          <CardHeader title="Delete shop" description="Removes this shop, its website and all its pictures. This cannot be undone." />
          <Button variant="danger" onClick={async () => {
            if (!window.confirm("Delete this shop, its website and all its pictures? This cannot be undone.")) return;
            if (await session({ action: "delete", confirm: "DELETE" })) { setKey(""); await call("/api/workspace"); }
          }}><Trash />Delete shop and start over</Button>
        </Card>
      </div>
    </div>
  );
}
