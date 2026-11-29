"use client";

import { salesSummary } from "@/lib/insights";
import { Header, type PanelProps } from "../shared";

const METHOD = { whatsapp: "WhatsApp order request", upi: "UPI (buyer pays you directly)", link: "Your payment page (check it there)", simulated: "Test checkout" } as const;

export function Orders({ data, busy, call }: PanelProps) {
  const sales = salesSummary(data.orders);
  return (
    <div className="space-y-3">
      <Header title="Orders">Orders from your website. Confirm stock, delivery and payment with the buyer on WhatsApp.</Header>
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Summary</h2>
        <button className="btn-quiet text-xs" disabled={busy} onClick={() => call("/api/workspace")}>Refresh</button>
      </div>
      <dl className="grid grid-cols-3 gap-2 text-center">
        {[["Orders", String(sales.count)], ["Ordered value", `₹${sales.requested.toLocaleString("en-IN")}`], ["You marked received", `₹${sales.received.toLocaleString("en-IN")}`]].map(([label, value]) => (
          <div key={label} className="rounded-xl bg-soft p-2"><dd className="text-lg font-bold">{value}</dd><dt className="text-[11px] text-muted">{label}</dt></div>
        ))}
      </dl>
      {sales.top.length > 0 && <p className="text-sm">Most ordered: {sales.top.map(([name, n]) => `${name} (${n})`).join(", ")}</p>}
      <p className="text-xs text-muted">Setu cannot see your bank or WhatsApp. Check your UPI app before marking money as received. Test orders are not counted.</p>
      {!data.orders.length && <p className="text-sm text-muted">No orders yet.</p>}
      {data.orders.map((o) => (
        <article key={o.id} className="card text-sm">
          <p className="font-semibold">#{o.id} · ₹{o.total} {o.method === "simulated" && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">TEST ORDER</span>}</p>
          <p className="text-muted">{o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}</p>
          <p className="text-xs text-muted">{METHOD[o.method]} · {new Date(o.at).toLocaleString("en-IN")}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <select className="field w-auto py-1 text-xs" aria-label={`Status of order ${o.id}`} value={o.status} disabled={busy} onChange={(e) => call("/api/order-status", { orderId: o.id, status: e.target.value })}>
              <option value="new">New</option><option value="accepted">Accepted</option><option value="fulfilled">Fulfilled</option><option value="cancelled">Cancelled</option>
            </select>
            <a className="btn-quiet text-xs" href={`/app/print?doc=order&id=${o.id}`} target="_blank">Order slip</a>
            {o.method !== "simulated" && <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={o.paid} disabled={busy} onChange={(e) => call("/api/order-status", { orderId: o.id, paid: e.target.checked })} /> I received the money</label>}
          </div>
        </article>
      ))}
    </div>
  );
}
