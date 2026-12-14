"use client";

import { CreditCard, ExternalLink, MessageCircle, Minus, Plus, ShoppingBag } from "lucide-react";
import { type CSSProperties, useState } from "react";
import QRCode from "qrcode";
import type { PaymentMethod, PublicRecord } from "@/lib/schema";
import { Dialog } from "../ui/dialog";

interface Placed { ref: string; total: number; method: PaymentMethod; whatsapp: string | null; upi: string | null; payLink: string | null; qr?: string }

export function Bag({ record, qty, change, clear, close, preview, online, sample, color, style }: {
  record: PublicRecord; qty: Record<string, number>; change: (id: string, by: number) => void; clear: () => void; close: () => void; preview: boolean; online: boolean; sample: boolean; color: string; style?: CSSProperties;
}) {
  const [placed, setPlaced] = useState<Placed | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const b = record.business;
  const lines = record.products.filter((p) => qty[p.id] > 0);
  const total = lines.reduce((s, p) => s + p.price * qty[p.id], 0);
  const payHost = b.paymentLink ? new URL(b.paymentLink).hostname : null;

  async function checkout(method: PaymentMethod) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(sample ? "/api/sample-checkout" : "/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        slug: record.slug, version: record.version, method, items: lines.map((p) => ({ productId: p.id, qty: qty[p.id] })),
      }) });
      const json = await res.json();
      if (!res.ok) return setError(json.error);
      if (json.checkout) return window.location.assign(json.checkout);
      setPlaced({ ...json, qr: json.upi ? await QRCode.toDataURL(json.upi, { width: 440, margin: 2 }) : undefined });
      clear();
    } catch { setError("Could not reach the server."); }
    finally { setBusy(false); }
  }

  const button = "flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-4 text-center text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-40 [&_svg]:size-4";
  const solid = { background: color, color: "#fff" };
  const quiet = `${button} ring-1 ring-inset ring-black/20`;
  /* eslint-disable @next/next/no-img-element */
  return (
    <Dialog open onOpenChange={(next) => { if (!next) close(); }} title="Your bag" layout="right" style={style}>
      <div className="flex-1 overflow-y-auto px-5 py-3">
        {!lines.length && !placed && (
          <div className="flex flex-col items-center py-16 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-subtle text-muted"><ShoppingBag className="size-5" /></span>
            <p className="mt-3 text-sm text-muted">Your bag is empty.</p>
          </div>
        )}
        <ul className="divide-y divide-line">
          {lines.map((p) => (
            <li key={p.id} className="flex gap-3 py-4">
              {p.photo ? <img src={p.photo} alt="" className="size-16 shrink-0 rounded-lg object-cover" /> : <div className="size-16 shrink-0 rounded-lg bg-subtle" />}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{p.name}</p>
                <p className="text-xs text-muted">₹{p.price.toLocaleString("en-IN")} / {p.unit}</p>
                <div className="mt-2 inline-flex items-center rounded-full ring-1 ring-inset ring-black/15">
                  <button className="grid size-8 place-items-center rounded-full hover:bg-black/5" aria-label={`Remove one ${p.name}`} onClick={() => { setPlaced(null); change(p.id, -1); }}><Minus className="size-3.5" /></button>
                  <span className="w-6 text-center text-sm tabular-nums">{qty[p.id]}</span>
                  <button className="grid size-8 place-items-center rounded-full hover:bg-black/5" aria-label={`Add one ${p.name}`} onClick={() => change(p.id, 1)}><Plus className="size-3.5" /></button>
                </div>
              </div>
              <p className="text-sm font-semibold tabular-nums">₹{(p.price * qty[p.id]).toLocaleString("en-IN")}</p>
            </li>
          ))}
        </ul>
        {placed && (
          <div role="status" className="mt-3 space-y-3 rounded-2xl bg-subtle p-4 text-sm leading-relaxed">
            {placed.method === "whatsapp" && placed.whatsapp && <>
              <p>Order {placed.ref} for ₹{placed.total.toLocaleString("en-IN")} is noted. <b>Send the message so the seller gets your details.</b></p>
              <a className={button} style={solid} href={placed.whatsapp} target="_blank" rel="noreferrer"><MessageCircle />Open WhatsApp</a>
            </>}
            {placed.method === "link" && placed.payLink && <>
              <p><b>Real money:</b> this opens {b.name}&apos;s page on {new URL(placed.payLink).hostname}. Enter <b>₹{placed.total}</b> and quote order {placed.ref}. This site cannot confirm or refund payments.</p>
              <a className={button} style={solid} href={placed.payLink} target="_blank" rel="noreferrer noopener"><ExternalLink />Open payment page</a>
            </>}
            {placed.method === "upi" && placed.upi && <>
              <p><b>Real money:</b> this pays {b.name}&apos;s UPI ID directly. Check the name shown in your UPI app. This site cannot confirm or refund payments.</p>
              {placed.qr && <img src={placed.qr} alt={`UPI QR code for ₹${placed.total}`} className="mx-auto size-52 rounded-lg bg-white" />}
              <a className={button} style={solid} href={placed.upi}>Open UPI app (₹{placed.total})</a>
            </>}
            {(placed.method === "upi" || placed.method === "link") && placed.whatsapp && <a className={`${quiet} bg-white`} href={placed.whatsapp} target="_blank" rel="noreferrer"><MessageCircle />Send order details on WhatsApp</a>}
          </div>
        )}
      </div>
      <div className="space-y-2 border-t border-line px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <p className="flex justify-between pb-1 font-semibold"><span>Total</span><span className="tabular-nums">₹{total.toLocaleString("en-IN")}</span></p>
        {preview && !sample && <p className="rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning">This is a preview. Ordering works on the published website.</p>}
        {online && <>
          <button className={button} style={solid} disabled={(preview && !sample) || !total || busy} onClick={() => checkout("dodo")}><CreditCard />Pay online, card or UPI</button>
          <p className="text-center text-xs text-muted">Secure checkout by Dodo Payments, in test mode: no real money moves.</p>
        </>}
        {b.whatsapp && <button className={online ? quiet : button} style={online ? undefined : solid} disabled={preview || !total || busy} onClick={() => checkout("whatsapp")}><MessageCircle />Order on WhatsApp</button>}
        {b.upiId && <button className={quiet} disabled={preview || !total || busy} onClick={() => checkout("upi")}>Pay the seller by UPI</button>}
        {payHost && <button className={quiet} disabled={preview || !total || busy} onClick={() => checkout("link")}>Pay on the seller&apos;s page ({payHost})</button>}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      </div>
    </Dialog>
  );
}
