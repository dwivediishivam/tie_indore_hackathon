import type { Order, PublicRecord } from "./schema.ts";

const lines = (r: PublicRecord) => r.products.filter((p) => p.inStock).map((p) => `• ${p.name}: ₹${p.price} / ${p.unit}`).join("\n");

export const whatsappText = (r: PublicRecord, storeUrl: string) =>
  `*${r.business.name}*, ${r.business.city}\n\n${lines(r)}\n\nOrder here: ${storeUrl}`;

export const socialCaption = (r: PublicRecord, storeUrl: string) =>
  `${r.business.name} from ${r.business.city} is now online.\n\n${lines(r)}\n\n${storeUrl}\n\n#${(r.business.city ?? "Local").replace(/\W/g, "")} #ShopLocal`;

export const hindiText = (r: PublicRecord, storeUrl: string) =>
  `*${r.business.name}* अब ऑनलाइन\n\n${lines(r)}\n\nऑर्डर करने के लिए: ${storeUrl}`;

/** Each opens the platform's own share screen. The owner reviews and posts; nothing is sent automatically. */
export const shareLinks = (message: string, storeUrl: string) => {
  const q = encodeURIComponent;
  return [
    ["WhatsApp", `https://wa.me/?text=${q(message)}`],
    ["Telegram", `https://t.me/share/url?url=${q(storeUrl)}&text=${q(message)}`],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${q(storeUrl)}`],
    ["X", `https://twitter.com/intent/tweet?text=${q(message.slice(0, 200))}&url=${q(storeUrl)}`],
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${q(storeUrl)}`],
    ["Email", `mailto:?subject=${q("Our online store")}&body=${q(message)}`],
  ] as const;
};

/** Illustrative Beckn-style catalogue. It is not schema-certified and nothing is sent to ONDC. */
export const ondcStyleCatalogue = (r: PublicRecord, absolute: (path?: string) => string | undefined = (p) => p) => ({
  _notice: "Illustrative ONDC/Beckn-style export. Not validated against the ONDC specification and not connected to the network.",
  "bpp/providers": [{
    id: r.slug,
    descriptor: { name: r.business.name, short_desc: r.business.description ?? "" },
    locations: [{ id: "L1", address: { city: r.business.city ?? "", state: r.business.state ?? "" } }],
    items: r.products.map((p) => ({
      id: p.id, location_id: "L1", category_id: p.category, descriptor: { name: p.name, long_desc: p.description, images: p.photo ? [absolute(p.photo)] : [] },
      price: { currency: "INR", value: p.price.toFixed(2) },
      quantity: { unitized: { measure: { unit: p.unit } }, available: { count: p.inStock ? "99" : "0" } },
    })),
  }],
});

/** Prefixing formula characters stops a product name running as a formula when the CSV is opened. */
const cell = (v: unknown) => {
  const s = String(v ?? "");
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

const toCsv = (rows: unknown[][]) => rows.map((row) => row.map(cell).join(",")).join("\n");

export const marketplaceCsv = (r: PublicRecord, absolute: (path?: string) => string | undefined = (p) => p) =>
  toCsv([["sku", "title", "price_inr", "unit", "category", "description", "image_url", "in_stock", "seller", "city"],
    ...r.products.map((p) => [p.id, p.name, p.price, p.unit, p.category, p.description, absolute(p.photo), p.inStock ? "yes" : "no", r.business.name, r.business.city])]);

/** For the owner's books. "marked_received" is their own note, not a bank confirmation. Test orders are left out. */
export const ordersCsv = (orders: Order[]) =>
  toCsv([["order_ref", "date", "items", "total_inr", "method", "status", "marked_received"],
    ...orders.filter((o) => o.method !== "simulated").map((o) => [o.id, o.at.slice(0, 10), o.items.map((i) => `${i.qty} x ${i.name} @ ${i.price}`).join("; "), o.total, o.method, o.status, o.paid ? "yes" : "no"])]);
