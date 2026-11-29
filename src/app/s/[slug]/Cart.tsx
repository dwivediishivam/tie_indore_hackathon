"use client";

import { useState } from "react";
import QRCode from "qrcode";
import { Chip } from "@/components/Chip";
import type { PaymentMethod, Product } from "@/lib/schema";

interface Placed { ref: string; total: number; method: PaymentMethod; whatsapp: string | null; upi: string | null; payLink: string | null; qr?: string }

export function Cart({ slug, version, products, hasUpi, payHost, hasWhatsapp, sellerName, color }: { slug: string; version: number; products: Product[]; hasUpi: boolean; payHost: string | null; hasWhatsapp: boolean; sellerName: string; color: string }) {
  const [qty, setQty] = useState<Record<string, number>>({});
  const [placed, setPlaced] = useState<Placed | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const total = products.reduce((s, p) => s + p.price * (qty[p.id] ?? 0), 0);
  const change = (id: string, by: number) => { setPlaced(null); setError(""); setQty((q) => ({ ...q, [id]: Math.max(0, Math.min(20, (q[id] ?? 0) + by)) })); };

  async function checkout(method: PaymentMethod) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        slug, version, method, items: Object.entries(qty).filter(([, n]) => n > 0).map(([productId, n]) => ({ productId, qty: n })),
      }) });
      const json = await res.json();
      if (!res.ok) return setError(json.error);
      setPlaced({ ...json, qr: json.upi ? await QRCode.toDataURL(json.upi, { width: 440, margin: 2 }) : undefined });
      setQty({});
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {products.map((p) => (
          <li key={p.id} className="card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.photo && <img src={p.photo} alt={p.name} className="mb-3 aspect-square w-full rounded-xl object-contain" />}
            <h2 className="font-semibold">{p.name}</h2>
            {p.description && <p className="text-sm text-muted">{p.description}</p>}
            <p className="text-sm text-muted"><span className="text-lg font-bold text-ink">₹{p.price}</span> / {p.unit}</p>
            {p.inStock ? (
              <div className="mt-2 flex items-center gap-3">
                <button className="btn-quiet" aria-label={`Remove one ${p.name}`} onClick={() => change(p.id, -1)}>−</button>
                <span className="w-6 text-center">{qty[p.id] ?? 0}</span>
                <button className="btn-quiet" aria-label={`Add one ${p.name}`} onClick={() => change(p.id, 1)}>+</button>
              </div>
            ) : <p className="mt-2 text-sm font-medium text-deep">Out of stock</p>}
          </li>
        ))}
      </ul>
      <div className="card mt-4 space-y-2">
        <p className="font-semibold">Total: ₹{total}</p>
        {hasWhatsapp && <button className="btn w-full" style={{ background: color }} disabled={!total || busy} onClick={() => checkout("whatsapp")}>Order on WhatsApp</button>}
        {hasUpi && <button className="btn-quiet w-full" disabled={!total || busy} onClick={() => checkout("upi")}>Pay the seller by UPI</button>}
        {payHost && <button className="btn-quiet w-full" disabled={!total || busy} onClick={() => checkout("link")}>Pay on the seller&apos;s payment page ({payHost})</button>}
        <button className="btn-quiet w-full" disabled={!total || busy} onClick={() => checkout("simulated")}><span className="mr-2"><Chip kind="SIMULATED" /></span> Test checkout</button>
        {error && <p role="alert" className="text-sm text-deep">{error}</p>}
        {placed && (
          <div role="status" className="rounded-xl bg-soft p-3 text-sm">
            {placed.method === "simulated" && <p>Test payment of ₹{placed.total} recorded. No money was moved.</p>}
            {placed.method === "whatsapp" && placed.whatsapp && <><p>Order {placed.ref} for ₹{placed.total} is noted. <b>Send the message so the seller gets your details.</b></p><a className="btn mt-2" style={{ background: color }} href={placed.whatsapp} target="_blank" rel="noreferrer">Open WhatsApp</a></>}
            {placed.method === "link" && placed.payLink && (
              <>
                <p><b>Real money:</b> this opens {sellerName}&apos;s page on {new URL(placed.payLink).hostname}. Enter <b>₹{placed.total}</b> and quote order {placed.ref}. This site cannot confirm or refund payments.</p>
                <a className="btn mt-2" style={{ background: color }} href={placed.payLink} target="_blank" rel="noreferrer noopener">Open payment page</a>
                {placed.whatsapp && <a className="btn-quiet ml-2 mt-2" href={placed.whatsapp} target="_blank" rel="noreferrer">Send order details</a>}
              </>
            )}
            {placed.method === "upi" && placed.upi && (
              <>
                <p><b>Real money:</b> this pays {sellerName}&apos;s UPI ID directly. Check the name shown in your UPI app before paying. This site cannot confirm or refund payments.</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {placed.qr && <img src={placed.qr} alt={`UPI QR code for ₹${placed.total}`} className="mx-auto mt-2 size-52" />}
                <a className="btn mt-2" style={{ background: color }} href={placed.upi}>Open UPI app (₹{placed.total})</a>
                {placed.whatsapp && <a className="btn-quiet ml-2 mt-2" href={placed.whatsapp} target="_blank" rel="noreferrer">Send order details</a>}
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
