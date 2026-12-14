import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { approve, propose } from "../src/lib/actions.ts";
import { emptyWorkspace, type Command, type Workspace } from "../src/lib/schema.ts";
import { jobSchema, type Job } from "../src/lib/jobs-types.ts";
import { afterApprove, amazonOwner, applyEvent, planJobs, waitingJob } from "../src/lib/jobs.ts";

const { privateKey } = generateKeyPairSync("ed25519");
const BOOK = "00000000-0000-4000-8000-000000000001";
const PICKLE = "00000000-0000-4000-8000-000000000002";
const ENV = { AMAZON_DEMO_SKU: "BOOK-SKU", AMAZON_DEMO_MRP: "549" };
const LINKS = { [BOOK]: { amazon: "BOOK-SKU" } };

function shop(): Workspace {
  const ws = emptyWorkspace("11111111-1111-4111-8111-111111111111", "shop-1111111111");
  const pending = propose(ws, [
    { type: "add_product", id: BOOK, name: "Malwa Recipes", price: 499, unit: "book", quantity: 482 },
    { type: "add_product", id: PICKLE, name: "Kairi Achaar", price: 120, unit: "jar" },
  ], "chat");
  return { ...approve({ ...ws, pending }, pending.id, privateKey), channelLinks: LINKS };
}

const plan = (commands: Command[], ws = shop()) => planJobs(commands, ws.passport, ws.channelLinks, ENV);
const withJob = (ws: Workspace, job: Partial<Job> = {}): Workspace =>
  ({ ...ws, jobs: [{ ...plan([{ type: "set_price", productId: BOOK, price: 479 }])[0], ...job }] });

test("approved edits to a linked product become Amazon jobs", () => {
  const jobs = plan([
    { type: "set_price", productId: BOOK, price: 479 },
    { type: "set_stock", productId: BOOK, inStock: true, quantity: 450 },
    { type: "set_name", productId: BOOK, name: "Malwa Recipes, 2nd edition" },
    { type: "set_description", productId: BOOK, description: "Home recipes from Malwa." },
  ]);
  assert.deepEqual(jobs.map((j) => [j.kind, j.status, j.productId, j.input]), [
    ["update_price", "queued", BOOK, { sku: "BOOK-SKU", price: 479, mrp: 549 }],
    ["update_stock", "queued", BOOK, { sku: "BOOK-SKU", quantity: 450 }],
    ["update_title", "queued", BOOK, { sku: "BOOK-SKU", title: "Malwa Recipes, 2nd edition" }],
    ["update_description", "queued", BOOK, { sku: "BOOK-SKU", description: "Home recipes from Malwa." }],
  ]);
  for (const job of jobs) assert.equal(jobSchema.safeParse(job).success, true);
});

test("unlinked products, stock without a count and website-only commands plan nothing", () => {
  assert.deepEqual(plan([
    { type: "set_price", productId: PICKLE, price: 130 },
    { type: "set_stock", productId: BOOK, inStock: false },
    { type: "set_category", productId: BOOK, category: "Books" },
  ]), []);
});

test("the last of two edits to the same field wins", () => {
  const jobs = plan([{ type: "set_price", productId: BOOK, price: 479 }, { type: "set_price", productId: BOOK, price: 489 }]);
  assert.deepEqual(jobs.map((j) => j.input.price), [489]);
});

test("a price above the demo SKU's MRP is never planned to run", () => {
  const [job] = plan([{ type: "set_price", productId: BOOK, price: 600 }]);
  assert.equal(job.status, "failed");
  assert.match(job.result!, /above the MRP of ₹549/);
  assert.equal(plan([{ type: "set_price", productId: BOOK, price: 549 }])[0].status, "queued", "MRP itself is allowed");
  const other = planJobs([{ type: "set_price", productId: BOOK, price: 400 }], shop().passport, { [BOOK]: { amazon: "OTHER" } }, ENV);
  assert.deepEqual([other[0].status, other[0].input], ["failed", { sku: "OTHER", price: 400 }], "no MRP is known for other SKUs, so nothing runs");
  assert.equal(planJobs([{ type: "set_price", productId: BOOK, price: 479 }], shop().passport, LINKS, {})[0].status, "failed", "nor without the demo env");
});

test("list_on_amazon for a product already linked to Amazon adds nothing", () => {
  const [job] = plan([{ type: "list_on_amazon", productId: BOOK, barcode: "9788173711466" }]);
  assert.deepEqual([job.kind, job.status], ["add_product", "failed"]);
  assert.match(job.result!, /Already on Amazon as SKU BOOK-SKU/);
});

test("only the owner's listed workspaces plan Amazon jobs that run", () => {
  const ws = shop();
  const env = { CLAUDE_CODE_WORKSPACES: ` other, ${ws.id} ` };
  assert.equal(amazonOwner(ws, env), true);
  assert.equal(amazonOwner({ id: "stranger" }, env), false);
  assert.equal(amazonOwner(ws, {}), false, "unset means nobody");

  const price: Command[] = [{ type: "set_price", productId: BOOK, price: 479 }];
  process.env.AMAZON_DEMO_SKU = ENV.AMAZON_DEMO_SKU;
  process.env.AMAZON_DEMO_MRP = ENV.AMAZON_DEMO_MRP;
  try {
    const stranger = afterApprove(ws, ws, price).jobs[0];
    assert.deepEqual([stranger.status, stranger.result], ["failed", "Amazon is not connected for this shop, so only the website changed."]);
    process.env.CLAUDE_CODE_WORKSPACES = ws.id;
    assert.equal(afterApprove(ws, ws, price).jobs[0].status, "queued");
  } finally {
    delete process.env.AMAZON_DEMO_SKU;
    delete process.env.AMAZON_DEMO_MRP;
    delete process.env.CLAUDE_CODE_WORKSPACES;
  }
});

test("list_on_amazon plans add_product from the approved product, even one added in the same proposal", () => {
  const ws = shop();
  const NEW = "00000000-0000-4000-8000-000000000003";
  const [job] = planJobs([
    { type: "add_product", id: NEW, name: "Indori Poha Guide", price: 199, unit: "book", quantity: 20, description: "A short guide." },
    { type: "list_on_amazon", productId: NEW, barcode: "9781234567897" },
  ], ws.passport, {}, ENV);
  assert.equal(job.kind, "add_product");
  assert.equal(job.productId, NEW);
  assert.deepEqual(job.input, { name: "Indori Poha Guide", price: 199, description: "A short guide.", quantity: 20, barcode: "9781234567897" });
});

test("afterApprove stores the planned jobs and keeps the last 50", () => {
  const ws = shop();
  const old = Array.from({ length: 50 }, () => withJob(ws).jobs[0]);
  const after = afterApprove(ws, { ...ws, jobs: old }, [{ type: "set_price", productId: BOOK, price: 479 }]);
  assert.equal(after.jobs.length, 50);
  assert.equal(after.jobs.at(-1)!.kind, "update_price");
  assert.notEqual(after.jobs[0].id, old[0].id);
  const untouched = { ...ws, jobs: [] };
  assert.equal(afterApprove(ws, untouched, [{ type: "set_category", productId: BOOK, category: "Books" }]), untouched);
});

test("worker events move a job through its statuses", () => {
  let ws = withJob(shop());
  const id = ws.jobs[0].id;
  ws = applyEvent(ws, id, { type: "step", text: "Opened the listing" });
  assert.equal(ws.jobs[0].status, "running");
  ws = applyEvent(ws, id, { type: "ask", text: "Amazon wants a login. Sign in on the laptop." });
  assert.equal(ws.jobs[0].status, "waiting_owner");
  assert.equal(waitingJob(ws)?.id, id);
  assert.equal(waitingJob(ws, Date.now() + 11 * 60_000), undefined, "after the worker's 10-minute wait, replies are ordinary messages");
  ws = applyEvent(ws, id, { type: "step", text: "Signed in" });
  assert.equal(waitingJob(ws), undefined);
  ws = applyEvent(ws, id, { type: "done", data: { value: "479" } });
  assert.deepEqual([ws.jobs[0].status, ws.jobs[0].result, ws.jobs[0].steps.length], ["done", "Saved: 479", 3]);
  assert.equal(applyEvent(ws, id, { type: "failed", text: "late" }), ws, "a finished job ignores later events");

  const own = withJob(shop());
  const f = applyEvent(own, own.jobs[0].id, { type: "failed", text: "Amazon showed a CAPTCHA" });
  assert.deepEqual([f.jobs[0].status, f.jobs[0].result], ["failed", "Amazon showed a CAPTCHA"]);
});

test("unknown jobs and screenshots leave the workspace unchanged; linked stores the SKU", () => {
  const ws = withJob(shop());
  assert.equal(applyEvent(ws, "00000000-0000-4000-8000-0000000000ff", { type: "step", text: "x" }), ws);
  assert.equal(applyEvent(ws, ws.jobs[0].id, { type: "screenshot", data: { jpegBase64: "AAAA" } }), ws);
  const linked = applyEvent(ws, ws.jobs[0].id, { type: "linked", data: { productId: PICKLE, externalId: "ACHAAR-1" } });
  assert.deepEqual(linked.channelLinks, { ...LINKS, [PICKLE]: { amazon: "ACHAAR-1" } });
});

test("a finished import proposes the new Amazon items and links them at once", () => {
  const base = shop();
  const importJob: Job = { ...withJob(base).jobs[0], kind: "import", productId: undefined, input: {} };
  const ws: Workspace = { ...base, jobs: [importJob] };
  const next = applyEvent(ws, importJob.id, { type: "done", data: { items: [
    { sku: "BOOK-SKU", title: "Malwa Recipes (Hindi)", price: 499, quantity: 482 },
    { sku: "GHEE-1", title: "Desi Ghee 500 ml", price: 650, quantity: 12 },
    { sku: "PURE-1", title: "100% pure silk saree", price: 4000 },
    { sku: "NOPRICE", title: "Notebook" },
    { sku: "ACH-2", title: "kairi achaar", price: 120 },
  ] } });
  assert.equal(next.jobs[0].status, "done");
  assert.match(next.jobs[0].result!, /Found 5 products on Amazon; 1 linked to the website product of the same name; 1 new/);
  assert.deepEqual(next.channelLinks[PICKLE], { amazon: "ACH-2" }, "a same-name website product is linked, not skipped");
  const [command] = next.pending!.commands;
  assert.equal(next.pending!.commands.length, 1);
  assert.equal(next.pending!.source, "chat");
  assert.deepEqual(command.type === "add_product" && { name: command.name, price: command.price, quantity: command.quantity },
    { name: "Desi Ghee 500 ml", price: 650, quantity: 12 });
  assert.deepEqual(next.channelLinks[(command as { id: string }).id], { amazon: "GHEE-1" });
  assert.deepEqual(next.passport, ws.passport, "nothing changes before Approve");

  const again = applyEvent({ ...next, jobs: [{ ...importJob, id: "00000000-0000-4000-8000-0000000000aa" }] },
    "00000000-0000-4000-8000-0000000000aa", { type: "done", data: { items: [{ sku: "GHEE-1", title: "Desi Ghee 500 ml", price: 650 }] } });
  assert.equal(again.pending, next.pending, "an item already waiting in the preview is not proposed twice");
  assert.match(again.jobs[0].result!, /already on the website/);
});
