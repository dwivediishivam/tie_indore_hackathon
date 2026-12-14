import { randomUUID } from "node:crypto";
import { z } from "zod";
import { dodoCheckoutLink, dodoReady } from "@/lib/dodo";
import { orderMessage, upiLink, whatsappLink } from "@/lib/orders";
import type { Order, PublicRecord } from "@/lib/schema";
import { body, handle, HttpError, rateLimit } from "@/lib/server/http";
import { store } from "@/lib/server/store";

/** Prices come from the signed record, never from the buyer. The platform never moves or confirms money. */
export async function POST(request: Request) {
  return handle(async () => {
    rateLimit(`order:${request.headers.get("x-forwarded-for") ?? "local"}`, 10);
    const input = await body(request, z.object({
      slug: z.string(), version: z.number().int(), method: z.enum(["whatsapp", "upi", "link", "dodo", "simulated"]),
      items: z.array(z.object({ productId: z.string(), qty: z.number().int().min(1).max(20) })).min(1).max(30),
    }));
    const shop = await store().loadBySlug(input.slug);
    if (!shop?.published) throw new HttpError(404, "Store not found.");
    let result: { order: Order; record: PublicRecord } | null = null;
    await store().mutate(shop.id, (ws) => {
      const record = ws.published!.record;
      if (record.version !== input.version) throw new HttpError(409, "The store was just updated. Reload to see current prices.");
      if (input.method === "upi" && !record.business.upiId) throw new HttpError(409, "This seller has not added a UPI ID.");
      if (input.method === "link" && !record.business.paymentLink) throw new HttpError(409, "This seller has not added a payment page.");
      if (input.method === "dodo" && !dodoReady()) throw new HttpError(409, "Online payment is not set up.");
      const items = input.items.map(({ productId, qty }) => {
        const p = record.products.find((x) => x.id === productId);
        if (!p?.inStock) throw new HttpError(409, "An item is no longer available.");
        return { name: p.name, qty, price: p.price };
      });
      const total = Math.round(items.reduce((s, i) => s + i.price * i.qty, 0) * 100) / 100;
      const order: Order = { id: randomUUID().slice(0, 8), at: new Date().toISOString(), items, total, method: input.method, status: "new", paid: false };
      result = { order, record };
      return { ...ws, orders: [order, ...ws.orders].slice(0, 50) };
    });
    const { order, record } = result!;
    return {
      ref: order.id, total: order.total, method: order.method,
      whatsapp: record.business.whatsapp ? whatsappLink(record.business.whatsapp, orderMessage(record, order)) : null,
      upi: order.method === "upi" ? upiLink(record, order) : null,
      payLink: order.method === "link" ? record.business.paymentLink! : null,
      checkout: order.method === "dodo" ? dodoCheckoutLink(input.slug, order, `${new URL(request.url).origin}/s/${input.slug}?order=${order.id}`) : null,
    };
  });
}
