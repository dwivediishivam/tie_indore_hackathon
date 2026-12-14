"use client";

import { salesSummary } from "@/lib/insights";
import { downloadHref, Header, type PanelProps } from "../shared";

const METHOD = { whatsapp: "WhatsApp order request", upi: "UPI (buyer pays you directly)", link: "Your payment page (check it there)", simulated: "Test checkout" } as const;

export function Orders({ data, busy, call, propose }: PanelProps) {
  const sales = salesSummary(data.orders);
  const b = data.draft.business;
  return (
    <div className="space-y-4">
      <Header title="Orders & Payments">Orders from your website, and how buyers pay you.</Header>
      <form key={`pay-${data.version}-${data.pending?.id}`} className="card grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end" onSubmit={(e) => {
        e.preventDefault();
        const fields = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v).trim()] as const).filter(([k, v]) => v && v !== (b as Record<string, unknown>)[k]));
        if (Object.keys(fields).length) void propose([{ type: "set_business", fields }], true);
      }}>
        <label className="block text-xs font-medium text-muted">UPI ID<input name="upiId" defaultValue={b.upiId ?? ""} placeholder="yourname@bank" className="field mt-1" /></label>
        <label className="block text-xs font-medium text-muted">Payment page link<input name="paymentLink" defaultValue={b.paymentLink ?? ""} placeholder="https://razorpay.me/yourshop" className="field mt-1" /></label>
        <button className="btn" disabled={busy}>Preview</button>
      </form>
      <div className="flex items-center justify-between pt-2">
        <h2 className="text-base font-semibold">Summary</h2>
        <div className="flex gap-2">
          {data.exports && sales.count > 0 && <a className="btn-quiet text-xs" download="orders.csv" href={downloadHref(data.exports.orders, "text/csv")}>Download CSV</a>}
          <button className="btn-quiet text-xs" disabled={busy} onClick={() => call("/api/workspace")}>Refresh</button>
        </div>
      </div>
      <dl className="grid grid-cols-3 gap-3">
        {[["Orders", String(sales.count)], ["Ordered value", `₹${sales.requested.toLocaleString("en-IN")}`], ["You marked received", `₹${sales.received.toLocaleString("en-IN")}`]].map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse justify-end gap-1 rounded-xl border border-neutral-200 bg-white p-3 shadow-xs sm:p-4"><dd className="text-lg font-semibold tabular-nums [overflow-wrap:anywhere] sm:text-xl">{value}</dd><dt className="text-xs text-muted">{label}</dt></div>
        ))}
      </dl>
      {sales.top.length > 0 && <p className="text-sm">Most ordered: {sales.top.map(([name, n]) => `${name} (${n})`).join(", ")}</p>}
      <p className="text-xs text-muted">Check your UPI app before marking an order paid.</p>
      {!data.orders.length && <p className="text-sm text-muted">No orders yet.</p>}
      {data.orders.map((o) => (
        <article key={o.id} className="card text-sm">
          <p className="font-semibold">#{o.id} · ₹{o.total} {o.method === "simulated" && <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 align-middle text-[10px] font-semibold tracking-wide text-amber-900">TEST ORDER</span>}</p>
          <p className="mt-1 text-muted">{o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}</p>
          <p className="mt-0.5 text-xs text-muted">{METHOD[o.method]} · {new Date(o.at).toLocaleString("en-IN")}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-neutral-100 pt-3">
            <select className="field w-auto py-1 text-xs" aria-label={`Status of order ${o.id}`} value={o.status} disabled={busy} onChange={(e) => call("/api/order-status", { orderId: o.id, status: e.target.value })}>
              <option value="new">New</option><option value="accepted">Accepted</option><option value="fulfilled">Fulfilled</option><option value="cancelled">Cancelled</option>
            </select>
            <a className="btn-quiet text-xs" href={`/app/print?doc=order&id=${o.id}`} target="_blank">Order slip</a>
            {o.method !== "simulated" && <label className="flex items-center gap-2 text-xs"><input type="checkbox" className="size-4 accent-brand" checked={o.paid} disabled={busy} onChange={(e) => call("/api/order-status", { orderId: o.id, paid: e.target.checked })} /> I received the money</label>}
          </div>
        </article>
      ))}
    </div>
  );
}
