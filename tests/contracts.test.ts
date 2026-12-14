import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { z } from "zod";
import { apply, approve, propose, ActionError } from "../src/lib/actions.ts";
import { commandSchema, emptyWorkspace, type Command, type Workspace } from "../src/lib/schema.ts";
import { jobSchema, workerEventBodySchema, workerEventSchema } from "../src/lib/jobs-types.ts";
import { sign, verify } from "../src/lib/worker-auth.ts";

const { privateKey } = generateKeyPairSync("ed25519");
const SECRET = "test-secret-not-real";
const BOOK = "00000000-0000-4000-8000-000000000001";

function shop(): Workspace {
  const ws = emptyWorkspace("11111111-1111-4111-8111-111111111111", "shop-1111111111");
  const pending = propose(ws, [{ type: "add_product", id: BOOK, name: "Malwa Recipes", price: 499, unit: "book", quantity: 482 }], "chat");
  return approve({ ...ws, pending }, pending.id, privateKey);
}

test("worker requests are signed over timestamp and body", () => {
  const body = JSON.stringify({ workspaceId: "w", job: { id: "j" } });
  const headers = sign(body, SECRET, 1_800_000_000);
  assert.match(headers["x-setu-sig"], /^[0-9a-f]{64}$/);
  assert.equal(verify(body, headers, SECRET, 1_800_000_000 + 299), true);
  assert.equal(verify(body, new Headers(headers), SECRET, 1_800_000_000), true);
  assert.equal(verify(body.replace("j", "k"), headers, SECRET, 1_800_000_000), false, "tampered body");
  assert.equal(verify(body, headers, SECRET, 1_800_000_000 + 301), false, "too old");
  assert.equal(verify(body, headers, "another-secret", 1_800_000_000), false, "wrong secret");
  assert.equal(verify(body, headers, "", 1_800_000_000), false, "unset secret");
  assert.equal(verify(body, {}, SECRET, 1_800_000_000), false, "missing headers");
  assert.equal(verify(body, { ...headers, "x-setu-sig": "zz" }, SECRET, 1_800_000_000), false, "garbled signature");
  assert.equal(verify(body, { ...headers, "x-setu-ts": "soon" }, SECRET, 1_800_000_000), false, "garbled timestamp");
});

test("new commands: names, stock counts and Amazon listings", () => {
  assert.ok(commandSchema.safeParse({ type: "set_name", productId: BOOK, name: "Malwa Recipes, 2nd ed." }).success);
  assert.ok(!commandSchema.safeParse({ type: "set_name", productId: BOOK, name: "" }).success);
  assert.ok(commandSchema.safeParse({ type: "list_on_amazon", productId: BOOK, barcode: "9788172234980" }).success);
  for (const barcode of ["1234567", "123456789012345", "97881722349X0", "978-8172234980"])
    assert.ok(!commandSchema.safeParse({ type: "list_on_amazon", productId: BOOK, barcode }).success, barcode);
  assert.ok(!commandSchema.safeParse({ type: "set_stock", productId: BOOK, inStock: true, quantity: 1.5 }).success);
  assert.ok(!commandSchema.safeParse({ type: "set_stock", productId: BOOK, inStock: true, quantity: 10_000 }).success);

  const ws = shop();
  assert.deepEqual(ws.passport.products[0].quantity, 482);
  const sold = apply(ws.passport, [{ type: "set_stock", productId: BOOK, inStock: true, quantity: 0 }]);
  assert.equal(sold.passport.products[0].inStock, false);
  assert.deepEqual(sold.changes[0], { label: "Stock of Malwa Recipes", before: "482 in stock", after: "out of stock" });
  assert.throws(() => propose(ws, [{ type: "set_stock", productId: BOOK, inStock: true, quantity: 482 }], "chat"), ActionError);
  const restocked = apply(sold.passport, [{ type: "set_stock", productId: BOOK, inStock: true }]).passport.products[0];
  assert.equal(restocked.inStock, true);
  assert.equal(restocked.quantity, undefined);

  const renamed = apply(ws.passport, [{ type: "set_name", productId: BOOK, name: "Malwa Kitchen" }]);
  assert.equal(renamed.passport.products[0].name, "Malwa Kitchen");
  assert.deepEqual(renamed.changes[0], { label: "Name of Malwa Recipes", before: "Malwa Recipes", after: "Malwa Kitchen" });
});

test("listing on Amazon previews a line but never changes the passport", () => {
  const ws = shop();
  const list: Command = { type: "list_on_amazon", productId: BOOK, barcode: "9788172234980" };
  const pending = propose(ws, [list], "chat");
  assert.deepEqual(pending.preview, [{ label: "Amazon", before: "not listed", after: "add Malwa Recipes (barcode 9788172234980)" }]);
  const after = approve({ ...ws, pending }, pending.id, privateKey);
  assert.deepEqual(after.passport, ws.passport);
  assert.equal(after.ledger.at(-1)?.source, "chat");
  assert.throws(() => propose(ws, [{ ...list, productId: "missing" }], "chat"), ActionError);
});

test("new workspaces carry the job fields", () => {
  const ws = emptyWorkspace("w", "shop-0000000000");
  assert.deepEqual([ws.jobs, ws.channelLinks], [[], {}]);
});

test("job and worker event shapes are checked on the wire", () => {
  const job = { id: crypto.randomUUID(), channel: "amazon", kind: "update_price", productId: BOOK, input: { price: 479, mrp: 549 }, status: "queued", steps: [], createdAt: new Date().toISOString() };
  assert.ok(jobSchema.safeParse(job).success);
  assert.ok(!jobSchema.safeParse({ ...job, kind: "delete_listing" }).success);
  assert.ok(!jobSchema.safeParse({ ...job, extra: 1 }).success);

  const ids = { workspaceId: crypto.randomUUID(), jobId: job.id };
  for (const event of [
    { type: "step", text: "Opened the listing" },
    { type: "done", data: { items: [{ sku: "BOOK-1", title: "Malwa Recipes", price: 499, quantity: 482 }] } },
    { type: "linked", data: { productId: BOOK, externalId: "BOOK-1" } },
    { type: "screenshot", data: { jpegBase64: Buffer.from([0xff, 0xd8, 0xff]).toString("base64") } },
  ]) {
    assert.ok(workerEventSchema.safeParse(event).success, event.type);
    assert.ok(workerEventBodySchema.safeParse({ ...ids, ...event }).success, event.type);
    assert.ok(!workerEventBodySchema.safeParse(event).success, `${event.type} without ids`);
  }
  assert.ok(!workerEventSchema.safeParse({ type: "step", text: "x", extra: 1 }).success);
  assert.ok(!workerEventSchema.safeParse({ type: "screenshot", data: { jpegBase64: "not base64!" } }).success);
});

