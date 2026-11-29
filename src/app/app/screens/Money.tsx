"use client";

import { salesSummary } from "@/lib/insights";
import { PAYMENT_HOSTS } from "@/lib/schema";
import { downloadHref, Header, type PanelProps } from "../shared";

export function Money({ data, busy, propose, go }: PanelProps) {
  const b = data.draft.business;
  const sales = salesSummary(data.orders);
  const ready: [string, boolean, string][] = [
    ["Business name and town", Boolean(b.name && b.city), "website"],
    ["Owner name", Boolean(b.ownerName), "here"],
    ["Yearly turnover (your figure)", b.turnoverRupees !== undefined, "here"],
    ["Business address", Boolean(b.address), "website"],
    ["Product catalogue", data.draft.products.length > 0, "products"],
    ["Live website", Boolean(data.published), "website"],
    ["Udyam registration marked finished (your note)", data.progress.udyam === "done", "connections"],
  ];
  const score = ready.filter(([, ok]) => ok).length;
  return (
    <>
      <Header title="Money and banking">Take payments into your own accounts, keep a simple order book and get your papers ready for a bank. Vyapar Setu never holds your money.</Header>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[["Orders", String(sales.count)], ["Ordered value", `₹${sales.requested.toLocaleString("en-IN")}`], ["You marked received", `₹${sales.received.toLocaleString("en-IN")}`], ["Still to collect", `₹${(sales.requested - sales.received).toLocaleString("en-IN")}`]].map(([l, v]) => <div key={l} className="card"><dd className="font-display text-2xl font-semibold">{v}</dd><dt className="text-xs text-muted">{l}</dt></div>)}
      </dl>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <form key={`pay-${data.version}-${data.pending?.id}`} className="card space-y-2" onSubmit={(e) => {
          e.preventDefault();
          const fields = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v).trim()] as const).filter(([k, v]) => v && v !== (b as Record<string, unknown>)[k]));
          if (Object.keys(fields).length) void propose([{ type: "set_business", fields }], true);
        }}>
          <h2 className="font-semibold">How buyers pay you</h2>
          <label className="block text-xs font-medium">Your UPI ID (shown on your website)<input name="upiId" defaultValue={b.upiId ?? ""} placeholder="yourname@bank" className="field mt-1" /></label>
          <label className="block text-xs font-medium">Your payment page link<input name="paymentLink" defaultValue={b.paymentLink ?? ""} placeholder="https://razorpay.me/yourshop" className="field mt-1" /></label>
          <p className="text-xs text-muted">Allowed sites: {PAYMENT_HOSTS.join(", ")}. Payments cannot be confirmed here; check your bank or gateway app.</p>
          <button className="btn" disabled={busy}>Preview payment setup</button>
        </form>
        <div className="card">
          <h2 className="font-semibold">Order book</h2>
          <p className="mt-1 text-sm text-muted">A spreadsheet of your orders for your own books or your accountant. It is not a tax invoice or a GST return.</p>
          {data.exports && sales.count > 0 ? <a className="btn mt-3" download="orders.csv" href={downloadHref(data.exports.orders, "text/csv")}>Download order sheet (CSV)</a> : <p className="mt-3 text-sm">No orders yet.</p>}
          <h2 className="mt-5 font-semibold">Private details for lenders</h2>
          <form key={`own-${data.version}-${data.pending?.id}`} className="mt-2 grid gap-2 sm:grid-cols-2" onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const fields: Record<string, unknown> = {};
            const owner = String(f.get("ownerName")).trim(), turnover = String(f.get("turnoverRupees")).trim();
            if (owner && owner !== b.ownerName) fields.ownerName = owner;
            if (turnover && Number(turnover) !== b.turnoverRupees) fields.turnoverRupees = Number(turnover);
            if (Object.keys(fields).length) void propose([{ type: "set_business", fields }], true);
          }}>
            <label className="text-xs font-medium">Owner name<input name="ownerName" defaultValue={b.ownerName ?? ""} className="field mt-1" /></label>
            <label className="text-xs font-medium">Yearly turnover ₹<input name="turnoverRupees" type="number" min={0} defaultValue={b.turnoverRupees ?? ""} className="field mt-1" /></label>
            <button className="btn-quiet sm:col-span-2" disabled={busy}>Preview private details</button>
          </form>
        </div>
        <div className="card xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Ready to talk to a lender?</h2><span className="text-sm font-semibold">{score} of {ready.length} ready</span></div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${(score / ready.length) * 100}%` }} /></div>
          <ul className="mt-3 grid gap-1 sm:grid-cols-2">{ready.map(([label, ok, where]) => <li key={label} className="text-sm">{ok ? "✓" : "○"} {label}{!ok && where !== "here" && <button className="ml-1 text-xs underline" onClick={() => go(where as "website")}>fix</button>}</li>)}</ul>
          <p className="mt-2 text-xs text-muted">This is a preparation list, not a credit score or a lender&apos;s eligibility rule.</p>
          <div className="mt-3 flex flex-wrap gap-2"><a className="btn" href="/app/print?doc=profile" target="_blank">Open business profile</a><button className="btn-quiet" onClick={() => go("connections")}>See banks and schemes</button></div>
        </div>
      </div>
    </>
  );
}
