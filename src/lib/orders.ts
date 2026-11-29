import type { Order, PublicRecord } from "./schema.ts";

export const orderMessage = (r: PublicRecord, order: Pick<Order, "id" | "items" | "total">) =>
  `Hello ${r.business.name}, I want to order (ref ${order.id}):\n${order.items.map((i) => `• ${i.qty} × ${i.name} @ ₹${i.price}`).join("\n")}\nTotal: ₹${order.total}`;

export const whatsappLink = (number: string, message: string) => `https://wa.me/91${number}?text=${encodeURIComponent(message)}`;

/** Standard UPI intent. Money would go straight to the seller; the platform cannot see or confirm it. */
export const upiLink = (r: PublicRecord, order: Pick<Order, "id" | "total">) =>
  `upi://pay?${new URLSearchParams({ pa: r.business.upiId!, pn: r.business.name ?? "Seller", am: order.total.toFixed(2), cu: "INR", tn: `Order ${order.id}` }).toString().replace(/\+/g, "%20")}`;
