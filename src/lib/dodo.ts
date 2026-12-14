import type { Order } from "./schema.ts";

// shortcut: test mode only, through one pay-what-you-want product on the platform's account; per-shop accounts come with live mode.
const API = "https://test.dodopayments.com";
const CHECKOUT = "https://test.checkout.dodopayments.com/buy";

export interface DodoPayment {
  id: string;
  status: string;
  /** Rupees. */
  amount: number;
  currency: string;
  at: string;
  order: string | null;
  method: string | null;
  refund: string | null;
  dispute: string | null;
}

export const dodoReady = () => Boolean(process.env.DODO_PAYMENTS_API_KEY && process.env.DODO_PRODUCT_ID);

/** A Dodo checkout link for one order, with its total fixed and the shop and order carried as metadata. */
export function dodoCheckoutLink(slug: string, order: Pick<Order, "id" | "total">, returnUrl: string) {
  const query = new URLSearchParams({
    quantity: "1", paymentAmount: String(order.total), paymentCurrency: "INR", showCurrencySelector: "false", showDiscounts: "false",
    metadata_setu_shop: slug, metadata_setu_order: order.id, redirect_url: returnUrl,
  });
  return `${CHECKOUT}/${process.env.DODO_PRODUCT_ID}?${query}`;
}

/** This shop's Dodo payments, newest first. The account holds other payments too, so only ones tagged with the shop count. */
export async function dodoPayments(slug: string): Promise<DodoPayment[]> {
  // shortcut: the newest 100 payments on the account; page through them once a shop has more.
  const res = await fetch(`${API}/payments?page_size=100`, {
    headers: { Authorization: `Bearer ${process.env.DODO_PAYMENTS_API_KEY}` }, signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Dodo payments ${res.status}`);
  const { items } = (await res.json()) as { items: RawPayment[] };
  return items.filter((p) => p.metadata?.setu_shop === slug).map((p) => ({
    id: p.payment_id, status: p.status, amount: p.total_amount / 100, currency: p.currency, at: p.created_at,
    order: p.metadata?.setu_order ?? null, method: p.payment_method ?? null, refund: p.refund_status ?? null, dispute: p.dispute_status ?? null,
  }));
}

/** Marks orders paid when Dodo reports a succeeded payment tagged with their id. Returns the same array when nothing changes. */
export function withDodoPayments(orders: Order[], payments: Pick<DodoPayment, "id" | "status" | "order">[]): Order[] {
  let changed = false;
  const next = orders.map((o) => {
    const paid = !o.dodoPaymentId && payments.find((p) => p.order === o.id && p.status === "succeeded");
    if (!paid) return o;
    changed = true;
    return { ...o, paid: true, dodoPaymentId: paid.id };
  });
  return changed ? next : orders;
}

interface RawPayment {
  payment_id: string;
  status: string;
  total_amount: number;
  currency: string;
  created_at: string;
  payment_method?: string | null;
  refund_status?: string | null;
  dispute_status?: string | null;
  metadata?: Record<string, string>;
}
