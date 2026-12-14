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

/** Exact sales figures by Indian calendar day, so chat answers and charts never do their own arithmetic. */
export function salesStats(orders: Order[], now = new Date()) {
  const real = orders.filter((o) => o.method !== "simulated" && o.status !== "cancelled");
  const day = (at: Date | string) => new Date(at).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const today = day(now);
  const yesterday = day(new Date(now.getTime() - 86_400_000));
  const [y, m] = today.split("-").map(Number);
  const lastMonth = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);
  const round = (n: number) => Math.round(n * 100) / 100;
  const totals = (list: Order[]) => ({
    orders: list.length, value: round(list.reduce((s, o) => s + o.total, 0)), received: round(list.filter((o) => o.paid).reduce((s, o) => s + o.total, 0)),
  });
  const on = (test: (d: string) => boolean) => totals(real.filter((o) => test(day(o.at))));
  const last14 = Array.from({ length: 14 }, (_, i) => day(new Date(now.getTime() - (13 - i) * 86_400_000)));
  const products = new Map<string, { units: number; value: number }>();
  for (const o of real) for (const i of o.items) {
    const p = products.get(i.name) ?? { units: 0, value: 0 };
    products.set(i.name, { units: p.units + i.qty, value: round(p.value + i.qty * i.price) });
  }
  return {
    today: on((d) => d === today), yesterday: on((d) => d === yesterday), last7Days: on((d) => d >= last14[7]),
    thisMonth: on((d) => d.startsWith(today.slice(0, 7))), lastMonth: on((d) => d.startsWith(lastMonth)), allTime: totals(real),
    byDay: last14.map((d) => ({ day: d, ...on((x) => x === d) })),
    byProduct: [...products].map(([name, p]) => ({ name, ...p })).sort((a, b) => b.value - a.value),
    unpaid: totals(real.filter((o) => !o.paid)),
  };
}
