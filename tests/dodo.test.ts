import { test } from "node:test";
import assert from "node:assert/strict";
import { dodoCheckoutLink, withDodoPayments } from "../src/lib/dodo.ts";
import { salesStats } from "../src/lib/insights.ts";
import type { Order } from "../src/lib/schema.ts";

const order = (id: string, at: string, total: number, extra: Partial<Order> = {}): Order =>
  ({ id, at, items: [{ name: "Stole", qty: 1, price: total }], total, method: "dodo", status: "new", paid: false, ...extra });

test("a Dodo checkout link fixes the order total and tags the shop and order", () => {
  process.env.DODO_PRODUCT_ID = "pdt_test";
  const url = new URL(dodoCheckoutLink("shop-abc", { id: "ord1", total: 650 }, "https://x.test/s/shop-abc?order=ord1"));
  assert.equal(url.pathname, "/buy/pdt_test");
  assert.equal(url.searchParams.get("paymentAmount"), "650");
  assert.equal(url.searchParams.get("metadata_setu_shop"), "shop-abc");
  assert.equal(url.searchParams.get("metadata_setu_order"), "ord1");
});

test("only a succeeded Dodo payment for that order marks it paid", () => {
  const orders = [order("a", "2026-12-14T05:00:00Z", 650), order("b", "2026-12-14T05:00:00Z", 900)];
  const after = withDodoPayments(orders, [{ id: "pay_1", status: "succeeded", order: "a" }, { id: "pay_2", status: "failed", order: "b" }]);
  assert.deepEqual(after.map((o) => [o.paid, o.dodoPaymentId]), [[true, "pay_1"], [false, undefined]]);
  assert.equal(withDodoPayments(after, [{ id: "pay_1", status: "succeeded", order: "a" }]), after);
});

test("sales figures follow the Indian calendar day and skip cancelled and test orders", () => {
  const now = new Date("2026-12-14T10:00:00Z");
  const stats = salesStats([
    order("a", "2026-12-13T19:00:00Z", 650, { paid: true }),
    order("b", "2026-12-13T17:00:00Z", 900),
    order("c", "2026-11-20T10:00:00Z", 300),
    order("d", "2026-12-14T09:00:00Z", 5000, { status: "cancelled" }),
    order("e", "2026-12-14T09:00:00Z", 100, { method: "simulated" }),
  ], now);
  assert.deepEqual(stats.today, { orders: 1, value: 650, received: 650 });
  assert.deepEqual(stats.yesterday, { orders: 1, value: 900, received: 0 });
  assert.deepEqual(stats.lastMonth, { orders: 1, value: 300, received: 0 });
  assert.equal(stats.byDay.length, 14);
  assert.deepEqual(stats.unpaid, { orders: 2, value: 1200, received: 0 });
});
