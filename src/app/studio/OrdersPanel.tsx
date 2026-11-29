"use client";

import { Chip } from "@/components/Chip";
import type { PanelProps } from "./shared";

const METHOD = { whatsapp: "WhatsApp order request", upi: "UPI (buyer pays you directly)", simulated: "Test checkout" } as const;

export function OrdersPanel({ data, busy, call }: PanelProps) {
  const open = data.orders.filter((o) => o.status !== "cancelled" && o.method !== "simulated");
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm"><b>{open.length}</b> order(s) · ₹{open.filter((o) => o.paid).reduce((s, o) => s + o.total, 0)} marked received by you</p>
        <button className="btn-quiet text-xs" disabled={busy} onClick={() => call("/api/workspace")}>Refresh</button>
      </div>
      <p className="text-xs text-muted">Setu cannot see your bank or WhatsApp. Check your UPI app before marking money as received. Test orders are not counted.</p>
      {!data.orders.length && <p className="text-sm text-muted">No orders yet.</p>}
      {data.orders.map((o) => (
        <article key={o.id} className="rounded-xl border p-3 text-sm">
          <p className="font-semibold">#{o.id} · ₹{o.total} {o.method === "simulated" && <Chip kind="SIMULATED" />}</p>
          <p className="text-muted">{o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}</p>
          <p className="text-xs text-muted">{METHOD[o.method]} · {new Date(o.at).toLocaleString("en-IN")}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <select className="field w-auto py-1 text-xs" aria-label={`Status of order ${o.id}`} value={o.status} disabled={busy} onChange={(e) => call("/api/order-status", { orderId: o.id, status: e.target.value })}>
              <option value="new">New</option><option value="accepted">Accepted</option><option value="fulfilled">Fulfilled</option><option value="cancelled">Cancelled</option>
            </select>
            {o.method !== "simulated" && <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={o.paid} disabled={busy} onChange={(e) => call("/api/order-status", { orderId: o.id, paid: e.target.checked })} /> I received the money</label>}
          </div>
        </article>
      ))}
    </div>
  );
}
