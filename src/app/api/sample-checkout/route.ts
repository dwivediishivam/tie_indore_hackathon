import { randomUUID } from "node:crypto";
import { z } from "zod";
import { dodoCheckoutLink, dodoReady } from "@/lib/dodo";
import { SAMPLE_SHOPS } from "@/lib/samples";
import { body, handle, HttpError, rateLimit } from "@/lib/server/http";

/** Dodo test checkout for a sample shop. Sample shops have no owner, so nothing is saved; the payment shows only in Dodo. */
export async function POST(request: Request) {
  return handle(async () => {
    rateLimit(`sample-checkout:${request.headers.get("x-forwarded-for") ?? "local"}`, 20);
    const input = await body(request, z.object({
      slug: z.string(), method: z.literal("dodo"),
      items: z.array(z.object({ productId: z.string(), qty: z.number().int().min(1).max(20) })).min(1).max(30),
    }));
    const shop = SAMPLE_SHOPS.find((s) => s.record.slug === input.slug);
    if (!shop) throw new HttpError(404, "Sample shop not found.");
    if (!dodoReady()) throw new HttpError(409, "Online payment is not set up.");
    const total = Math.round(input.items.reduce((sum, { productId, qty }) => {
      const product = shop.record.products.find((p) => p.id === productId);
      if (!product?.inStock) throw new HttpError(409, "An item is no longer available.");
      return sum + product.price * qty;
    }, 0) * 100) / 100;
    const order = { id: randomUUID().slice(0, 8), total };
    return { ref: order.id, total, method: "dodo", whatsapp: null, upi: null, payLink: null,
      checkout: dodoCheckoutLink(shop.record.slug, order, `${new URL(request.url).origin}/shops/${shop.slug}?order=${order.id}`) };
  });
}
