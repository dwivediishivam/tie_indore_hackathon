import { randomUUID } from "node:crypto";
import { ActionError, apply, draftPassport, proposeMore } from "./actions.ts";
import type { Job, WorkerEvent } from "./jobs-types.ts";
import type { Command, Passport, Workspace } from "./schema.ts";
import { ownerWorkspaces, sign } from "./worker-auth.ts";

type Env = Record<string, string | undefined>;
type ImportItem = NonNullable<NonNullable<Extract<WorkerEvent, { type: "done" }>["data"]>["items"]>[number];

const MAX_JOBS = 50;
const MAX_STEPS = 200;
const MAX_PRODUCTS = 30;
// The worker's own wait for an answer (ASK_TIMEOUT_MS in worker/index.ts); after it the job is gone on the laptop.
const ASK_TIMEOUT_MS = 10 * 60_000;
const NOT_CONNECTED = "Amazon is not connected for this shop, so only the website changed.";
/** The step a job gets when the laptop could not be reached. */
export const OFFLINE_STEP = "Laptop is offline; will run when it is back";

/** Pure: the connector jobs an approved set of commands needs. `env` supplies AMAZON_DEMO_SKU and AMAZON_DEMO_MRP. */
export function planJobs(commands: Command[], before: Passport, links: Workspace["channelLinks"], env: Env = process.env): Job[] {
  // The approved passport, so a product added in the same proposal can be listed.
  const { passport } = apply(before, commands);
  let jobs: Job[] = [];
  const plan = (job: Job) => { jobs = [...jobs.filter((j) => j.kind !== job.kind || j.productId !== job.productId), job]; };
  for (const c of commands) {
    if (c.type === "list_on_amazon") {
      const p = passport.products.find((x) => x.id === c.productId);
      const listed = links?.[c.productId]?.amazon;
      const job = p && newJob("add_product", p.id, { name: p.name, price: p.price, description: p.description, quantity: p.quantity, photoUrl: p.photo, barcode: c.barcode });
      if (job) plan(listed ? { ...job, status: "failed", result: `Already on Amazon as SKU ${listed}, so nothing was added.` } : job);
      continue;
    }
    if (!("productId" in c)) continue;
    const sku = links?.[c.productId]?.amazon;
    if (!sku) continue;
    if (c.type === "set_price") {
      const mrp = sku === env.AMAZON_DEMO_SKU ? Number(env.AMAZON_DEMO_MRP) || undefined : undefined;
      const job = newJob("update_price", c.productId, { sku, price: c.price, mrp });
      plan(mrp === undefined ? { ...job, status: "failed", result: `No MRP is known for SKU ${sku}, so the Amazon price was not changed.` }
        : c.price > mrp ? { ...job, status: "failed", result: `₹${c.price} is above the MRP of ₹${mrp}, so the Amazon price was not changed.` }
        : job);
    } else if (c.type === "set_stock" && c.quantity !== undefined) plan(newJob("update_stock", c.productId, { sku, quantity: c.quantity }));
    else if (c.type === "set_name") plan(newJob("update_title", c.productId, { sku, title: c.name }));
    else if (c.type === "set_description") plan(newJob("update_description", c.productId, { sku, description: c.description }));
  }
  return jobs;
}

/** Creates (or reuses a still queued) read-only catalogue import and dispatches it; it needs no approval because it changes nothing. */
export async function startImport(workspaceId: string): Promise<Job> {
  let job = newJob("import", undefined, {});
  const { store } = await import("./server/store.ts");
  await store().mutate(workspaceId, (ws) => {
    if (!amazonOwner(ws)) throw new ActionError(NOT_CONNECTED);
    const queued = ws.jobs?.find((j) => j.kind === "import" && j.status === "queued");
    if (queued) job = queued;
    return queued ? ws : { ...ws, jobs: [...(ws.jobs ?? []), job].slice(-MAX_JOBS) };
  });
  await dispatchJobs(workspaceId, [job]);
  return (await store().load(workspaceId))?.jobs?.find((j) => j.id === job.id) ?? job;
}

/** The chat's reply to "Mera Amazon store jodo". */
export const importReply = (job: Job) => job.steps.at(-1)?.text === OFFLINE_STEP
  ? "Dukaan ka computer abhi offline hai. Online hone ke baad \"Mera Amazon store jodo\" phir bhejiye."
  : "Theek hai! Laptop par Seller Central padh raha hoon. Products milte hi preview bhejunga.";

/** Only the owner's own workspaces reach the real seller account; with CLAUDE_CODE_WORKSPACES unset, none do. */
export function amazonOwner(ws: Pick<Workspace, "id">, env: Env = process.env): boolean {
  return ownerWorkspaces(env).includes(ws.id);
}

/** Stores the planned jobs as queued; runs inside the same store().mutate as approve(). */
export function afterApprove(before: Workspace, after: Workspace, commands: Command[]): Workspace {
  const owner = amazonOwner(after);
  const planned = planJobs(commands, before.passport, after.channelLinks ?? {})
    .map((j): Job => (owner || j.status !== "queued" ? j : { ...j, status: "failed", result: NOT_CONNECTED }));
  return planned.length ? { ...after, jobs: [...(after.jobs ?? []), ...planned].slice(-MAX_JOBS) } : after;
}

/**
 * Posts `jobs` and every job still queued in the workspace, oldest first, so jobs left while the laptop was offline go too;
 * the worker runs a job id once. From the first failure on, jobs stay queued with an offline step.
 */
export async function dispatchJobs(workspaceId: string, jobs: Job[]): Promise<void> {
  const { store } = await import("./server/store.ts");
  const ws = await store().load(workspaceId);
  if (!ws || !amazonOwner(ws)) return;
  const stored = ws.jobs ?? [];
  const queued = [...stored, ...jobs.filter((j) => !stored.some((s) => s.id === j.id))].filter((j) => j.status === "queued");
  let sent = 0;
  while (sent < queued.length && accepted(await postToWorker("/jobs", { workspaceId, job: queued[sent] }))) sent++;
  const offline = new Set(queued.slice(sent).map((j) => j.id));
  if (!offline.size) return;
  await store().mutate(workspaceId, (ws) => withJobs(ws, (j) =>
    offline.has(j.id) && j.status === "queued" && j.steps.at(-1)?.text !== OFFLINE_STEP ? withStep(j, OFFLINE_STEP) : j));
}

/** Pure state update for one worker event. Unknown jobs, and finished jobs except for `linked`, are left as they are. */
export function applyEvent(ws: Workspace, jobId: string, event: WorkerEvent): Workspace {
  const job = ws.jobs?.find((j) => j.id === jobId);
  if (!job || (isSettled(job) && event.type !== "linked")) return ws;
  const put = (next: Job) => withJobs(ws, (j) => (j.id === jobId ? next : j));
  switch (event.type) {
    case "step": return put({ ...withStep(job, event.text), status: "running" });
    case "ask": return put({ ...withStep(job, event.text), status: "waiting_owner" });
    case "failed": return put({ ...job, status: "failed", result: event.text });
    case "done":
      if (job.kind === "import") return imported(ws, job, event.data?.items ?? []);
      return put({ ...job, status: "done", result: event.text ?? (event.data?.value ? `Saved: ${event.data.value}` : "Done") });
    case "linked": {
      const { productId, externalId } = event.data;
      return { ...ws, channelLinks: { ...ws.channelLinks, [productId]: { ...ws.channelLinks?.[productId], amazon: externalId } } };
    }
    case "screenshot": return ws;
  }
}

/** The job waiting on the owner, until the worker's own wait for the answer has run out. */
export function waitingJob(ws: Workspace, now = Date.now()): Job | undefined {
  return (ws.jobs ?? []).filter((j) => j.status === "waiting_owner" && now - Date.parse(j.steps.at(-1)?.at ?? j.createdAt) < ASK_TIMEOUT_MS).at(-1);
}

/**
 * Forwards the owner's reply to a job waiting on them. False when the worker has no question open (already answered,
 * or it restarted), so the text is an ordinary message. Throws an ActionError when the laptop cannot be reached.
 */
export async function answerJob(workspaceId: string, job: Job, text: string): Promise<boolean> {
  const status = await postToWorker(`/jobs/${job.id}/answer`, { text: text.trim().slice(0, 1_000) });
  if (status === 409) return false;
  if (!accepted(status)) throw new ActionError("The shop's computer is offline right now. Reply again once it is back.");
  const { store } = await import("./server/store.ts");
  await store().mutate(workspaceId, (ws) => withJobs(ws, (j) => (j.id === job.id && j.status === "waiting_owner" ? { ...j, status: "running" } : j)));
  return true;
}

/** Pure: a finished import links website products of the same name and proposes the other Amazon items, linked at once. */
function imported(ws: Workspace, job: Job, items: ImportItem[]): Workspace {
  const draft = draftPassport(ws);
  const names = new Set(draft.products.map((p) => p.name.toLowerCase()));
  const skus = new Set(draft.products.map((p) => ws.channelLinks?.[p.id]?.amazon));
  const fresh: { sku: string; command: Extract<Command, { type: "add_product" }> & { id: string } }[] = [];
  const matched: Record<string, { amazon: string }> = {};
  for (const item of items) {
    const name = item.title.slice(0, 60).trim();
    const same = draft.products.find((p) => p.name.toLowerCase() === name.toLowerCase() && !ws.channelLinks?.[p.id]?.amazon && !matched[p.id]);
    if (same && !skus.has(item.sku)) {
      matched[same.id] = { amazon: item.sku };
      skus.add(item.sku);
      continue;
    }
    if (draft.products.length + fresh.length >= MAX_PRODUCTS) break;
    if (item.price === undefined || skus.has(item.sku) || names.has(name.toLowerCase())) continue;
    const command = { type: "add_product" as const, id: randomUUID(), name, price: item.price, unit: "piece",
      ...(item.quantity !== undefined ? { quantity: Math.min(item.quantity, 9_999) } : {}) };
    // Skips a title the website would refuse, such as one with an unbacked claim.
    try { apply(draft, [command]); } catch { continue; }
    names.add(name.toLowerCase());
    skus.add(item.sku);
    fresh.push({ sku: item.sku, command });
  }
  const linkedNote = Object.keys(matched).length ? `; ${Object.keys(matched).length} linked to the website product of the same name` : "";
  const found = `Found ${items.length} product${items.length === 1 ? "" : "s"} on Amazon${linkedNote}`;
  const finish = (result: string): Workspace => ({
    ...withJobs(ws, (j) => (j.id === job.id ? { ...job, status: "done", result } : j)),
    channelLinks: { ...ws.channelLinks, ...matched },
  });
  if (!fresh.length) return finish(`${found}; all are already on the website.`);
  const done = finish(`${found}; ${fresh.length} new for the website.`);
  try {
    const pending = proposeMore(done, fresh.map((f) => f.command), "chat");
    return { ...done, pending, channelLinks: { ...done.channelLinks, ...Object.fromEntries(fresh.map((f) => [f.command.id, { amazon: f.sku }])) } };
  } catch (error) {
    if (!(error instanceof ActionError)) throw error;
    return finish(`${found}; ${error.message}`);
  }
}

function newJob(kind: Job["kind"], productId: string | undefined, input: Record<string, unknown>): Job {
  return {
    id: randomUUID(), channel: "amazon", kind, ...(productId ? { productId } : {}),
    input: Object.fromEntries(Object.entries(input).filter(([, v]) => v !== undefined)),
    status: "queued", steps: [], createdAt: new Date().toISOString(),
  };
}

const isSettled = (job: Job) => job.status === "done" || job.status === "failed";
const withStep = (job: Job, text: string): Job => ({ ...job, steps: [...job.steps, { at: new Date().toISOString(), text }].slice(-MAX_STEPS) });
const withJobs = (ws: Workspace, fn: (job: Job) => Job): Workspace => ({ ...ws, jobs: (ws.jobs ?? []).map(fn) });

const accepted = (status: number) => status >= 200 && status < 300;

/** Signed POST to the laptop worker; its HTTP status, or 0 when it is not configured or unreachable. */
async function postToWorker(path: string, payload: unknown): Promise<number> {
  const url = process.env.WORKER_URL, secret = process.env.WORKER_SECRET;
  if (!url || !secret) return 0;
  const body = JSON.stringify(payload);
  try {
    const res = await fetch(`${url.replace(/\/+$/, "")}${path}`, {
      method: "POST", body, signal: AbortSignal.timeout(5_000),
      headers: { "content-type": "application/json", ...sign(body, secret, Date.now() / 1000) },
    });
    if (!res.ok) console.error(`[jobs] worker refused ${path}: ${res.status}`);
    return res.status;
  } catch (error) {
    console.error(`[jobs] worker unreachable for ${path}:`, error);
    return 0;
  }
}
