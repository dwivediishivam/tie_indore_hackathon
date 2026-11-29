import type { Order } from "./schema.ts";

/** Test checkouts and cancelled orders never count. "Received" is the owner's own mark. */
export function salesSummary(orders: Order[]) {
  const real = orders.filter((o) => o.method !== "simulated" && o.status !== "cancelled");
  const sum = (list: Order[]) => Math.round(list.reduce((s, o) => s + o.total, 0) * 100) / 100;
  const units = new Map<string, number>();
  for (const o of real) for (const i of o.items) units.set(i.name, (units.get(i.name) ?? 0) + i.qty);
  return {
    count: real.length,
    requested: sum(real),
    received: sum(real.filter((o) => o.paid)),
    top: [...units].sort((a, b) => b[1] - a[1]).slice(0, 3),
  };
}
