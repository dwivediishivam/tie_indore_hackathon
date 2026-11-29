"use client";

import { useState } from "react";
import QRCode from "qrcode";
import type { PaymentMethod, PublicRecord } from "@/lib/schema";

interface Placed { ref: string; total: number; method: PaymentMethod; whatsapp: string | null; upi: string | null; payLink: string | null; qr?: string }

export function Bag({ record, qty, change, clear, close, preview, color }: {
  record: PublicRecord; qty: Record<string, number>; change: (id: string, by: number) => void; clear: () => void; close: () => void; preview: boolean; color: string;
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
      const res = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        slug: record.slug, version: record.version, method, items: lines.map((p) => ({ productId: p.id, qty: qty[p.id] })),
      }) });
      const json = await res.json();
      if (!res.ok) return setError(json.error);
      setPlaced({ ...json, qr: json.upi ? await QRCode.toDataURL(json.upi, { width: 440, margin: 2 }) : undefined });
      clear();
    } catch { setError("Could not reach the server."); }
    finally { setBusy(false); }
  }

  const button = "w-full rounded-full px-4 py-3 text-sm font-semibold disabled:opacity-40";
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45" onClick={close}>
      <aside role="dialog" aria-label="Your bag" className="flex h-full w-full max-w-md flex-col bg-white text-ink shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b px-5 py-4">
          <h2 className="font-display text-xl font-semibold">Your bag</h2>
          <button className="rounded-full border px-3 py-1 text-sm" onClick={close}>Close</button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-3">
          {!lines.length && !placed && <p className="py-10 text-center text-sm text-muted">Your bag is empty.</p>}
          <ul className="divide-y">
            {lines.map((p) => (
              <li key={p.id} className="flex gap-3 py-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.photo ? <img src={p.photo} alt="" className="size-16 rounded-lg object-cover" /> : <div className="size-16 rounded-lg bg-soft" />}
                <div className="flex-1">
                  <p className="text-sm font-semibold">{p.name}</p>
                  <p className="text-xs text-muted">₹{p.price.toLocaleString("en-IN")} / {p.unit}</p>
                  <div className="mt-1 flex items-center gap-3">
                    <button className="size-8 rounded-full border" aria-label={`Remove one ${p.name}`} onClick={() => { setPlaced(null); change(p.id, -1); }}>−</button>
                    <span className="w-5 text-center text-sm">{qty[p.id]}</span>
                    <button className="size-8 rounded-full border" aria-label={`Add one ${p.name}`} onClick={() => change(p.id, 1)}>+</button>
                  </div>
                </div>
                <p className="text-sm font-semibold">₹{(p.price * qty[p.id]).toLocaleString("en-IN")}</p>
              </li>
            ))}
          </ul>
          {placed && (
            <div role="status" className="mt-3 rounded-2xl bg-soft p-4 text-sm">
              {placed.method === "simulated" && <p>Test payment of ₹{placed.total.toLocaleString("en-IN")} recorded. No money was moved.</p>}
              {placed.method === "whatsapp" && placed.whatsapp && <>
                <p>Order {placed.ref} for ₹{placed.total.toLocaleString("en-IN")} is noted. <b>Send the message so the seller gets your details.</b></p>
                <a className={`${button} mt-3 block text-center text-white`} style={{ background: color }} href={placed.whatsapp} target="_blank" rel="noreferrer">Open WhatsApp</a>
              </>}
              {placed.method === "link" && placed.payLink && <>
                <p><b>Real money:</b> this opens {b.name}&apos;s page on {new URL(placed.payLink).hostname}. Enter <b>₹{placed.total}</b> and quote order {placed.ref}. This site cannot confirm or refund payments.</p>
                <a className={`${button} mt-3 block text-center text-white`} style={{ background: color }} href={placed.payLink} target="_blank" rel="noreferrer noopener">Open payment page</a>
              </>}
              {placed.method === "upi" && placed.upi && <>
                <p><b>Real money:</b> this pays {b.name}&apos;s UPI ID directly. Check the name shown in your UPI app. This site cannot confirm or refund payments.</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {placed.qr && <img src={placed.qr} alt={`UPI QR code for ₹${placed.total}`} className="mx-auto mt-2 size-52" />}
                <a className={`${button} mt-2 block text-center text-white`} style={{ background: color }} href={placed.upi}>Open UPI app (₹{placed.total})</a>
              </>}
              {(placed.method === "upi" || placed.method === "link") && placed.whatsapp && <a className={`${button} mt-2 block border text-center`} href={placed.whatsapp} target="_blank" rel="noreferrer">Send order details on WhatsApp</a>}
            </div>
          )}
        </div>
        <div className="space-y-2 border-t px-5 py-4">
          <p className="flex justify-between font-semibold"><span>Total</span><span>₹{total.toLocaleString("en-IN")}</span></p>
          {preview && <p className="rounded-xl bg-amber-50 p-2 text-xs">This is a preview. Ordering works on the published website.</p>}
          {b.whatsapp && <button className={`${button} text-white`} style={{ background: color }} disabled={preview || !total || busy} onClick={() => checkout("whatsapp")}>Order on WhatsApp</button>}
          {b.upiId && <button className={`${button} border`} disabled={preview || !total || busy} onClick={() => checkout("upi")}>Pay the seller by UPI</button>}
          {payHost && <button className={`${button} border`} disabled={preview || !total || busy} onClick={() => checkout("link")}>Pay on the seller&apos;s page ({payHost})</button>}
          <button className="w-full text-xs text-muted underline disabled:opacity-40" disabled={preview || !total || busy} onClick={() => checkout("simulated")}>Try a test checkout (simulated, no money)</button>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        </div>
      </aside>
    </div>
  );
}
