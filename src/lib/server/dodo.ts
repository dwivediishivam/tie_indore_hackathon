import "server-only";
import { dodoPayments, dodoReady, withDodoPayments, type DodoPayment } from "../dodo.ts";
import type { Workspace } from "../schema.ts";
import { store } from "./store.ts";

/** Reads the shop's Dodo payments and saves any orders they paid. A Dodo outage leaves the workspace as it was. */
export async function syncDodo(ws: Workspace): Promise<{ ws: Workspace; payments: DodoPayment[] }> {
  if (!dodoReady() || !ws.orders.some((o) => o.method === "dodo")) return { ws, payments: [] };
  const payments = await dodoPayments(ws.slug).catch((error) => { console.error("dodo:", error.message); return []; });
  if (withDodoPayments(ws.orders, payments) === ws.orders) return { ws, payments };
  return { ws: await store().mutate(ws.id, (current) => ({ ...current, orders: withDodoPayments(current.orders, payments) })), payments };
}
