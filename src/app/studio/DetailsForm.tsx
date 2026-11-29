"use client";

import type { Business } from "@/lib/schema";

const TEXT = [
  ["name", "Business name"], ["ownerName", "Owner name (private)"], ["description", "Short description"], ["tagline", "Tagline"], ["city", "City"], ["state", "State"],
  ["whatsapp", "WhatsApp number (shown publicly)"], ["upiId", "UPI ID (shown publicly)"], ["fssaiNumber", "FSSAI number, if you have one"], ["gstin", "GSTIN, if you have one"],
  ["address", "Shop address (shown publicly)"], ["hours", "Opening hours"], ["deliveryArea", "Delivery area"],
  ["paymentLink", "Your payment page link, e.g. https://razorpay.me/yourshop"],
] as const;
const YES_NO = [
  ["sellsOnMarketplaces", "Will you sell through e-commerce platforms?"], ["sellsOutsideState", "Will you sell outside your state?"], ["prepackaged", "Do you sell pre-packed goods?"],
] as const;

export function DetailsForm({ business, busy, onPropose }: { business: Business; busy: boolean; onPropose: (fields: Business) => void }) {
  return (
    <details className="rounded-xl border p-3">
      <summary className="cursor-pointer text-sm font-semibold">Business details and checklist questions</summary>
      <form className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const fields: Record<string, unknown> = {};
        for (const [key, value] of form) {
          const v = String(value).trim();
          if (!v) continue;
          const next = key === "turnoverRupees" ? Number(v) : YES_NO.some(([k]) => k === key) ? v === "yes" : v;
          if (next !== (business as Record<string, unknown>)[key]) fields[key] = next;
        }
        onPropose(fields as Business);
      }}>
        {TEXT.map(([key, label]) => <label key={key} className="text-xs font-medium">{label}<input name={key} defaultValue={business[key] ?? ""} className="field mt-1" /></label>)}
        <label className="text-xs font-medium">Yearly turnover in rupees (private)
          <input name="turnoverRupees" type="number" min={0} step={1} defaultValue={business.turnoverRupees ?? ""} className="field mt-1" />
        </label>
        <label className="text-xs font-medium">Business type
          <select name="kind" defaultValue={business.kind ?? ""} className="field mt-1"><option value="">Not set</option><option value="food_manufacturer">I make food products</option><option value="other_goods">Other goods</option></select>
        </label>
        <label className="text-xs font-medium">Store colour
          <select name="theme" defaultValue={business.theme ?? ""} className="field mt-1"><option value="">Default (red)</option><option value="red">Red</option><option value="saffron">Saffron</option><option value="green">Green</option><option value="blue">Blue</option></select>
        </label>
        {YES_NO.map(([key, label]) => (
          <label key={key} className="text-xs font-medium">{label}
            <select name={key} defaultValue={business[key] === undefined ? "" : business[key] ? "yes" : "no"} className="field mt-1"><option value="">Not answered</option><option value="yes">Yes</option><option value="no">No</option></select>
          </label>
        ))}
        <button className="btn sm:col-span-2" disabled={busy}>Preview changes</button>
      </form>
    </details>
  );
}
