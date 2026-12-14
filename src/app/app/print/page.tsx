"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { ArrowLeft, Printer } from "lucide-react";
import { Button, Spinner, buttonClass } from "@/components/ui";
import type { WorkspaceView } from "@/lib/server/view";

const date = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { dateStyle: "medium" });

export default function PrintPage() {
  const [data, setData] = useState<WorkspaceView | null>(null);
  const [query, setQuery] = useState({ doc: "", id: "" });
  const [qr, setQr] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setQuery({ doc: params.get("doc") ?? "pricelist", id: params.get("id") ?? "" });
    fetch("/api/workspace", { cache: "no-store" }).then(async (res) => {
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setData(json);
      setQr(await QRCode.toDataURL(json.storeUrl, { width: 600, margin: 1 }));
    }).catch(() => setError("Could not load your workspace."));
  }, []);

  if (!data || !query.doc) return <main className="mx-auto flex max-w-2xl items-center gap-2 p-8 text-sm text-muted">{error || <><Spinner />Preparing your document…</>}</main>;
  const record = data.published?.record;
  const b = data.passport.business;
  const order = data.orders.find((o) => o.id === query.id);
  const unavailable = <p className="text-sm">This document is not available. {query.doc === "order" ? "The order was not found." : "Publish your website first."}</p>;

  // eslint-disable-next-line @next/next/no-img-element
  const code = (size: string) => qr && <img src={qr} alt="QR code for the website" className={size} />;

  let body = unavailable;
  if (query.doc === "pricelist" && record) body = (
    <>
      <h1 className="text-3xl font-bold">{record.business.name}</h1>
      <p className="text-muted">Price list · {[record.business.city, record.business.state].filter(Boolean).join(", ")} · {date(record.issuedAt)}</p>
      <table className="mt-6 w-full text-left">
        <thead><tr className="border-b-2 border-ink"><th className="py-2">Product</th><th>Pack</th><th className="text-right">Price</th></tr></thead>
        <tbody>{record.products.map((p) => <tr key={p.id} className="border-b"><td className="py-2">{p.name}{p.inStock ? "" : " (out of stock)"}</td><td>{p.unit}</td><td className="text-right font-semibold">₹{p.price}</td></tr>)}</tbody>
      </table>
      <div className="mt-8 flex items-center gap-5">{code("size-32")}<div className="text-sm"><b>Scan to order online</b><p className="break-all">{data.storeUrl}</p><p>WhatsApp {record.business.whatsapp}</p></div></div>
    </>
  );
  if (query.doc === "card" && record) body = (
    <div className="mx-auto max-w-sm rounded-3xl border-4 border-ink p-8 text-center">
      <h1 className="text-3xl font-bold">{record.business.name}</h1>
      <p className="mt-2 text-lg">Order from your phone</p>
      <p className="text-lg">फ़ोन से ऑर्डर करें</p>
      <div className="mt-4 flex justify-center">{code("size-64")}</div>
      <p className="mt-3 text-sm">WhatsApp {record.business.whatsapp}</p>
    </div>
  );
  if (query.doc === "profile") {
    const rows: [string, string | undefined][] = [
      ["Business name", b.name], ["Owner", b.ownerName], ["Business type", b.kind === "food_manufacturer" ? "Food products maker" : b.kind ? "Other goods" : undefined],
      ["About", b.description], ["Address", [b.address, b.city, b.state].filter(Boolean).join(", ") || undefined], ["WhatsApp", b.whatsapp], ["UPI ID", b.upiId],
      ["FSSAI number", b.fssaiNumber], ["GSTIN", b.gstin], ["Yearly turnover (owner's figure)", b.turnoverRupees === undefined ? undefined : `₹${b.turnoverRupees.toLocaleString("en-IN")}`],
      ["Products listed", String(data.passport.products.length)], ["Website", record ? data.storeUrl : undefined],
    ];
    body = (
      <>
        <h1 className="text-2xl font-bold">Business profile</h1>
        <p className="mt-1 rounded-lg bg-subtle p-3 text-sm"><b>Self-declared by the business owner.</b> Not verified by Vyapar Setu or any government body. This is not a certificate or an application form.</p>
        <table className="mt-4 w-full text-left text-sm"><tbody>{rows.map(([label, value]) => <tr key={label} className="border-b align-top"><th className="w-28 py-2 pr-3 font-medium text-muted sm:w-52">{label}</th><td className="py-2 [overflow-wrap:anywhere]">{value ?? "Not provided"}</td></tr>)}</tbody></table>
        {data.published && <p className="mt-4 break-all text-xs text-muted">Public record version {data.published.record.version}, signed {date(data.published.record.issuedAt)}. Signature: {data.published.signature}</p>}
      </>
    );
  }
  if (query.doc === "order" && order) body = (
    <>
      <h1 className="text-2xl font-bold">{b.name}</h1>
      <p className="text-sm text-muted">Order slip #{order.id} · {date(order.at)}{order.method === "simulated" ? " · TEST ORDER, no money moved" : ""}</p>
      <table className="mt-4 w-full text-left text-sm">
        <thead><tr className="border-b-2 border-ink"><th className="py-2">Item</th><th>Qty</th><th>Rate</th><th className="text-right">Amount</th></tr></thead>
        <tbody>{order.items.map((i) => <tr key={i.name} className="border-b"><td className="py-2">{i.name}</td><td>{i.qty}</td><td>₹{i.price}</td><td className="text-right">₹{Math.round(i.qty * i.price * 100) / 100}</td></tr>)}</tbody>
      </table>
      <p className="mt-3 text-right text-lg font-bold">Total ₹{order.total}</p>
      <p className="mt-4 text-xs text-muted">Order summary only. This is not a tax invoice or a proof of payment.</p>
    </>
  );

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 print:p-0">
      <div className="mb-8 flex flex-wrap gap-2 print:hidden"><Button variant="primary" onClick={() => window.print()}><Printer />Print or save as PDF</Button><a className={buttonClass()} href="/app"><ArrowLeft />Back to the app</a></div>
      {body}
    </main>
  );
}
