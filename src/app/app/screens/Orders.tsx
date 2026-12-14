"use client";

import { Download, Megaphone, Printer, Receipt, RefreshCw } from "lucide-react";
import { Badge, Button, buttonClass, Card, CardHeader, cardClass, EmptyState, Field, Input, PageHeader, Select } from "@/components/ui";
import { salesSummary } from "@/lib/insights";
import { downloadHref, type PanelProps } from "../shared";

const METHOD = { whatsapp: "WhatsApp order request", upi: "UPI (buyer pays you directly)", link: "Your payment page (check it there)", dodo: "Paid online with Dodo (test mode)", simulated: "Test checkout" } as const;

export function Orders({ data, busy, call, propose, go }: PanelProps) {
  const sales = salesSummary(data.orders);
  const b = data.draft.business;
  return (
    <>
      <PageHeader title="Orders" description="Orders from your website, and how buyers pay you."
        actions={<>
          {data.exports && sales.count > 0 && <a className={buttonClass()} download="orders.csv" href={downloadHref(data.exports.orders, "text/csv")}><Download />Download CSV</a>}
          <Button disabled={busy} onClick={() => call("/api/workspace")}><RefreshCw />Refresh</Button>
        </>} />
      <dl className="grid grid-cols-3 gap-3 sm:gap-4">
        {[["Orders", String(sales.count)], ["Ordered value", `₹${sales.requested.toLocaleString("en-IN")}`], ["You marked received", `₹${sales.received.toLocaleString("en-IN")}`]].map(([label, value]) => (
          <div key={label} className={`${cardClass} flex flex-col-reverse justify-end gap-1`}><dd className="font-display text-2xl leading-8 tabular-nums [overflow-wrap:anywhere] sm:text-3xl sm:leading-9">{value}</dd><dt className="text-xs text-muted sm:text-sm">{label}</dt></div>
        ))}
      </dl>
      {sales.top.length > 0 && <p className="mt-4 text-sm">Most ordered: {sales.top.map(([name, n]) => `${name} (${n})`).join(", ")}</p>}

      <h2 className="mt-8 text-base font-semibold">Recent orders</h2>
      <p className="text-sm text-muted">Check your UPI app before marking an order paid.</p>
      {data.orders.length ? (
        <ul className="mt-4 space-y-3">
          {data.orders.map((o) => (
            <li key={o.id} className={`${cardClass} text-sm`}>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold">#{o.id}</p>
                {o.method === "simulated" && <Badge tone="warning">Test order</Badge>}
                {o.paid && <Badge tone="success" dot>Paid</Badge>}
                <p className="ml-auto text-base font-semibold tabular-nums">₹{o.total.toLocaleString("en-IN")}</p>
              </div>
              <p className="mt-1">{o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}</p>
              <p className="mt-0.5 text-xs text-muted">{METHOD[o.method]} · {new Date(o.at).toLocaleString("en-IN")}</p>
              <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-3">
                <Select size="sm" className="w-36" aria-label={`Status of order ${o.id}`} value={o.status} disabled={busy} onChange={(e) => call("/api/order-status", { orderId: o.id, status: e.target.value })}>
                  <option value="new">New</option><option value="accepted">Accepted</option><option value="fulfilled">Fulfilled</option><option value="cancelled">Cancelled</option>
                </Select>
                <a className={buttonClass({ size: "sm" })} href={`/app/print?doc=order&id=${o.id}`} target="_blank"><Printer />Order slip</a>
                {o.method !== "simulated" && <label className="flex min-h-8 items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-brand" checked={o.paid} disabled={busy} onChange={(e) => call("/api/order-status", { orderId: o.id, paid: e.target.checked })} />I received the money</label>}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState className="mt-4" icon={Receipt} title="No orders yet" action={<Button onClick={() => go("marketing")}><Megaphone />Share your shop</Button>}>Orders placed on your website appear here.</EmptyState>
      )}

      <Card className="mt-8">
        <form key={`pay-${data.version}-${data.pending?.id}`} onSubmit={(e) => {
          e.preventDefault();
          const fields = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v).trim()] as const).filter(([k, v]) => v && v !== (b as Record<string, unknown>)[k]));
          if (Object.keys(fields).length) void propose([{ type: "set_business", fields }], true);
        }}>
          <CardHeader title="How buyers pay you" description="WhatsApp orders always work. Add your UPI ID or payment page so buyers can pay you directly." />
          <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <Field label="UPI ID"><Input name="upiId" defaultValue={b.upiId ?? ""} placeholder="yourname@bank" /></Field>
            <Field label="Payment page link"><Input name="paymentLink" defaultValue={b.paymentLink ?? ""} placeholder="https://razorpay.me/yourshop" /></Field>
            <Button variant="primary" disabled={busy}>Preview payment details</Button>
          </div>
        </form>
      </Card>
    </>
  );
}
