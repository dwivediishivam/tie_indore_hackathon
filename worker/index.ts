import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { setTimeout as delay } from "node:timers/promises";
import { ActionError } from "../src/lib/errors.ts";
import { answerRequestSchema, jobRequestSchema, type Job, type WorkerEvent } from "../src/lib/jobs-types.ts";
import { ownerWorkspaces, sign, verify } from "../src/lib/worker-auth.ts";
import { chat, HAS_CLAUDE, PLAN } from "./chat.ts";

/** What the worker hands a connector for one job. */
export interface JobIO {
  send(event: WorkerEvent): Promise<void>;
  /** Posts an ask event and resolves with the owner's reply; after 10 minutes it rejects and aborts `signal`. */
  ask(text: string): Promise<string>;
  signal: AbortSignal;
}

const PORT = Number(process.env.PORT || 8787);
const SECRET = process.env.WORKER_SECRET ?? "";
const SETU_URL = process.env.SETU_URL ?? "";
const CONNECTOR = process.env.CONNECTOR || "fake";
const ASK_TIMEOUT_MS = 10 * 60_000;
const MAX_BODY = 12_000_000;

if (!SECRET || !SETU_URL || (CONNECTOR !== "fake" && CONNECTOR !== "amazon")) {
  console.error("worker: set WORKER_SECRET, SETU_URL and CONNECTOR=fake|amazon (see worker/.env.example)");
  process.exit(1);
}
// The real account fails closed: prompt.ts only guards the demo SKU and its MRP when they are set.
if (CONNECTOR === "amazon" && (SECRET.length < 32 || !process.env.AMAZON_DEMO_SKU || !Number(process.env.AMAZON_DEMO_MRP) || !HAS_CLAUDE)) {
  console.error("worker: CONNECTOR=amazon needs AMAZON_DEMO_SKU, AMAZON_DEMO_MRP, ANTHROPIC_API_KEY or CLAUDE_CODE_OAUTH_TOKEN, and a WORKER_SECRET of 32+ characters (openssl rand -hex 32)");
  process.exit(1);
}

// Loaded lazily so the fake connector runs without the Agent SDK.
const { run } = CONNECTOR === "amazon" ? await import("./connectors/amazon.ts") : await import("./connectors/fake.ts");
const EVENTS_URL = new URL("/api/worker/events", SETU_URL);

type Queued = { workspaceId: string; job: Job };
const queue: Queued[] = [];
const seen = new Set<string>();
const waiting = new Map<string, (answer: string) => void>();
let active: Queued | null = null;

const server = createServer((req, res) => {
  route(req, res).catch((error) => {
    console.error("worker: request failed", error);
    if (!res.headersSent) reply(res, 500, { error: "internal error" });
  });
});
// Loopback only: Tailscale Funnel forwards to 127.0.0.1.
server.listen(PORT, "127.0.0.1", () => {
  const address = server.address();
  const chatMode = !HAS_CLAUDE ? "off" : PLAN ? `your Claude plan, ${ownerWorkspaces().length} owner workspace(s) through a tunnel` : "API key";
  console.log(`worker listening on http://localhost:${typeof address === "object" && address ? address.port : PORT} (connector ${CONNECTOR}, chat ${chatMode})`);
});

async function route(req: IncomingMessage, res: ServerResponse) {
  const { pathname } = new URL(req.url ?? "/", "http://worker");
  if (req.method === "GET" && pathname === "/health") return reply(res, 200, { ok: true, busy: active !== null, connector: CONNECTOR });
  const answerFor = pathname.match(/^\/jobs\/([^/]+)\/answer$/)?.[1];
  if (req.method !== "POST" || (pathname !== "/jobs" && pathname !== "/chat" && !answerFor)) return reply(res, 404, { error: "not found" });

  const body = await readBody(req);
  if (body === null) return reply(res, 413, { error: "body too large" });
  if (!verify(body, req.headers, SECRET, Date.now() / 1000)) return reply(res, 401, { error: "bad signature" });
  const json = parseJson(body);
  if (pathname === "/chat") return reply(res, ...(await chat(json, req.headers)));

  if (answerFor) {
    const parsed = answerRequestSchema.safeParse(json);
    if (!parsed.success) return reply(res, 400, { error: "invalid answer" });
    const resolve = waiting.get(answerFor);
    if (!resolve) return reply(res, 409, { error: "no question is waiting for this job" });
    resolve(parsed.data.text);
    return reply(res, 202, { ok: true });
  }

  const parsed = jobRequestSchema.safeParse(json);
  if (!parsed.success) return reply(res, 400, { error: "invalid job" });
  // A job dispatched twice runs once.
  if (!seen.has(parsed.data.job.id)) {
    seen.add(parsed.data.job.id);
    queue.push(parsed.data);
    void pump();
  }
  reply(res, 202, { ok: true });
}

async function pump() {
  if (active) return;
  while ((active = queue.shift() ?? null)) await runJob(active);
}

async function runJob({ workspaceId, job }: Queued) {
  console.log(`worker: job ${job.id} (${job.kind}) started`);
  const controller = new AbortController();
  let finished = false;
  const send = async (event: WorkerEvent) => {
    finished ||= event.type === "done" || event.type === "failed";
    await post(workspaceId, job.id, event);
  };
  // Waits before the ask is posted, so a reply that beats a retried ask event still lands.
  const ask = async (text: string) => {
    const answer = new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => {
        waiting.delete(job.id);
        const error = new ActionError("No answer from the owner within 10 minutes, so the Amazon job stopped.");
        controller.abort(error);
        reject(error);
      }, ASK_TIMEOUT_MS);
      waiting.set(job.id, (reply) => {
        clearTimeout(timer);
        waiting.delete(job.id);
        resolve(reply);
      });
    });
    await send({ type: "ask", text });
    return answer;
  };

  try {
    await run(job, { send, ask, signal: controller.signal });
    if (!finished) await send({ type: "failed", text: "The connector stopped without a result." });
  } catch (error) {
    const reason = controller.signal.aborted ? controller.signal.reason : error;
    const refused = reason instanceof ActionError;
    console.error(`worker: job ${job.id} failed:`, refused ? reason.message : error);
    if (!finished) await send({ type: "failed", text: refused ? reason.message : "The Amazon step stopped on an error on the shop's computer." });
  }
  console.log(`worker: job ${job.id} finished`);
}

/** Signs and posts one event; retries network errors and 5xx, then logs and gives up so the queue keeps moving. */
async function post(workspaceId: string, jobId: string, event: WorkerEvent) {
  const body = JSON.stringify({ workspaceId, jobId, ...clipped(event) });
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(EVENTS_URL, {
        method: "POST",
        headers: { "content-type": "application/json", ...sign(body, SECRET, Date.now() / 1000) },
        body,
        signal: AbortSignal.timeout(15_000),
      });
      if (res.ok) return;
      console.error(`worker: ${event.type} event for job ${jobId} got HTTP ${res.status}`);
      if (res.status < 500) return;
    } catch (error) {
      console.error(`worker: ${event.type} event for job ${jobId} not delivered`, error);
    }
    if (attempt < 3) await delay(attempt * 1_000);
  }
}

// Every text on the wire is 1 to 1,000 characters (jobs-types.ts).
function clipped(event: WorkerEvent): WorkerEvent {
  const clip = (text: string) => text.trim().slice(0, 1_000) || "-";
  if (event.type === "done") {
    const value = event.data?.value;
    return { ...event, text: event.text ? clip(event.text) : undefined, data: event.data && { ...event.data, value: value ? clip(value) : undefined } };
  }
  return "text" in event ? { ...event, text: clip(event.text) } : event;
}

async function readBody(req: IncomingMessage): Promise<string | null> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_BODY) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function parseJson(body: string): unknown {
  try { return JSON.parse(body); } catch { return null; }
}

function reply(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
}
