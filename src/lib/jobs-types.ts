import { z } from "zod";

export const JOB_KINDS = ["import", "add_product", "update_price", "update_stock", "update_title", "update_description"] as const;
export const JOB_STATUSES = ["queued", "running", "waiting_owner", "done", "failed"] as const;

export interface Job {
  id: string;
  channel: "amazon";
  kind: (typeof JOB_KINDS)[number];
  productId?: string;
  /** Approved values and product facts, never raw chat text. */
  input: Record<string, unknown>;
  status: (typeof JOB_STATUSES)[number];
  steps: { at: string; text: string }[];
  result?: string;
  createdAt: string;
}

export type WorkerEvent =
  | { type: "step"; text: string }
  | { type: "ask"; text: string }
  | { type: "done"; text?: string; data?: { value?: string; items?: { sku: string; title: string; price?: number; quantity?: number }[] } }
  | { type: "failed"; text: string }
  | { type: "linked"; data: { productId: string; externalId: string } }
  | { type: "screenshot"; data: { jpegBase64: string } };

/** Body of POST {SETU_URL}/api/worker/events. */
export type WorkerEventBody = { workspaceId: string; jobId: string } & WorkerEvent;

const line = z.string().trim().min(1).max(1_000);
const id = z.string().min(1).max(64);

export const jobSchema: z.ZodType<Job> = z.strictObject({
  id: z.uuid(),
  channel: z.literal("amazon"),
  kind: z.enum(JOB_KINDS),
  productId: id.optional(),
  input: z.record(z.string(), z.unknown()),
  status: z.enum(JOB_STATUSES),
  steps: z.array(z.strictObject({ at: z.string(), text: line })).max(200),
  result: line.optional(),
  createdAt: z.string(),
});

export const workerEventSchema: z.ZodType<WorkerEvent> = eventVariants({});
export const workerEventBodySchema: z.ZodType<WorkerEventBody> = eventVariants({ workspaceId: z.uuid(), jobId: z.uuid() });

/** Body of POST {WORKER_URL}/jobs. */
export const jobRequestSchema = z.strictObject({ workspaceId: z.uuid(), job: jobSchema });
/** Body of POST {WORKER_URL}/jobs/:id/answer. */
export const answerRequestSchema = z.strictObject({ text: line });

// Strict objects cannot be intersected, so the wire body repeats each variant with the ids added.
function eventVariants<T extends z.ZodRawShape>(extra: T) {
  const item = z.strictObject({
    sku: z.string().trim().min(1).max(100),
    title: z.string().trim().min(1).max(500),
    price: z.number().positive().max(1_000_000).optional(),
    quantity: z.number().int().min(0).max(1_000_000).optional(),
  });
  return z.discriminatedUnion("type", [
    z.strictObject({ ...extra, type: z.literal("step"), text: line }),
    z.strictObject({ ...extra, type: z.literal("ask"), text: line }),
    z.strictObject({ ...extra, type: z.literal("done"), text: line.optional(),
      data: z.strictObject({ value: line.optional(), items: z.array(item).max(200).optional() }).optional() }),
    z.strictObject({ ...extra, type: z.literal("failed"), text: line }),
    z.strictObject({ ...extra, type: z.literal("linked"), data: z.strictObject({ productId: id, externalId: z.string().trim().min(1).max(100) }) }),
    // A JPEG of at most 1.5 MB.
    z.strictObject({ ...extra, type: z.literal("screenshot"), data: z.strictObject({ jpegBase64: z.string().max(2_000_000).regex(/^[A-Za-z0-9+/]+={0,2}$/) }) }),
  ]);
}
