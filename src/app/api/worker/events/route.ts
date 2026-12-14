import { applyEvent } from "@/lib/jobs";
import { workerEventBodySchema, type Job, type WorkerEvent } from "@/lib/jobs-types";
import type { ChatMessage, Workspace } from "@/lib/schema";
import { handle, HttpError } from "@/lib/server/http";
import { store } from "@/lib/server/store";
import { keepImages } from "@/lib/server/uploads";
import { verify } from "@/lib/worker-auth";

const MAX_BODY_CHARS = 2_100_000;
const MAX_SCREENSHOT_BYTES = 1_500_000;
const FIELD: Partial<Record<Job["kind"], string>> = { update_price: "price", update_stock: "stock", update_title: "title", update_description: "description" };

/** Events from the laptop worker, signed with WORKER_SECRET. The owner sees questions, the final result and its screenshot in the chat. */
export async function POST(request: Request) {
  return handle(async () => {
    const raw = await request.text();
    if (raw.length > MAX_BODY_CHARS) throw new HttpError(413, "That is too large.");
    if (!verify(raw, request.headers, process.env.WORKER_SECRET ?? "", Date.now() / 1000)) throw new HttpError(401, "Bad signature.");
    let json: unknown;
    try { json = JSON.parse(raw); } catch { throw new HttpError(400, "That is not valid JSON."); }
    const parsed = workerEventBodySchema.safeParse(json);
    if (!parsed.success) throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid event.");
    const { workspaceId, jobId, ...event } = parsed.data;
    // Checked first, because mutate() would create a missing workspace.
    const current = await store().load(workspaceId);
    const job = current?.jobs?.find((j) => j.id === jobId);
    if (!current || !job) throw new HttpError(404, "Unknown job.");

    if (event.type === "screenshot") {
      const bytes = Buffer.from(event.data.jpegBase64, "base64");
      if (bytes.length > MAX_SCREENSHOT_BYTES) throw new HttpError(413, "That screenshot is too large.");
      const [path] = await keepImages(current, [bytes]);
      await store().mutate(workspaceId, (latest) => say(latest, { role: "setu", text: "Amazon Seller Central mein ab yeh dikh raha hai:", images: [path] }));
      return { ok: true, path };
    }

    await store().mutate(workspaceId, (latest) => {
      const before = latest.jobs?.find((j) => j.id === jobId) ?? job;
      const next = applyEvent(latest, jobId, event);
      const text = chatLine(before, next, event);
      return text ? say(next, { role: "setu", text }) : next;
    });
    return { ok: true };
  });
}

/** What the owner reads in the chat: a question, or the final outcome once. Progress steps stay in the job card. */
function chatLine(before: Job, ws: Workspace, event: WorkerEvent): string | null {
  if (before.status === "done" || before.status === "failed") return null;
  const product = ws.passport.products.find((p) => p.id === before.productId)?.name;
  switch (event.type) {
    case "ask": return `Amazon ka kaam ruka hai: ${event.text}\nHo jaaye to yahin jawab likhiye.`;
    case "failed": return `Amazon par yeh nahi ho paaya: ${event.text}`;
    case "done": {
      if (before.kind === "import") return ws.jobs.find((j) => j.id === before.id)?.result ?? "Amazon store jud gaya.";
      const value = event.text ?? event.data?.value;
      const what = before.kind === "add_product" ? `${product ?? "Product"} add ho gaya${value ? ` (SKU ${value})` : ""}`
        : `${product ? `${product} ka ` : ""}${FIELD[before.kind] ?? "badlav"} save ho gaya${value ? `: ${value}` : ""}`;
      return `Ho gaya! Amazon Seller Central mein ${what}. amazon.in par yeh Amazon ki jaanch ke baad dikhega.`;
    }
    default: return null;
  }
}

const say = (ws: Workspace, message: ChatMessage): Workspace => ({ ...ws, chat: [...ws.chat, message].slice(-60) });
