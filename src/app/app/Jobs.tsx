"use client";

import { Badge } from "@/components/ui";
import type { WorkspaceView } from "@/lib/server/view";

type Job = WorkspaceView["jobs"][number];

const KIND: Record<Job["kind"], string> = {
  import: "Read your Amazon catalogue", add_product: "Add product on Amazon", update_price: "Update price on Amazon",
  update_stock: "Update stock on Amazon", update_title: "Update title on Amazon", update_description: "Update description on Amazon",
};
const STATUS: Record<Job["status"], [string, "neutral" | "info" | "warning" | "success" | "danger"]> = {
  queued: ["Queued", "neutral"], running: ["Running", "info"], waiting_owner: ["Waiting for you", "warning"], done: ["Done", "success"], failed: ["Failed", "danger"],
};

export const jobActive = (job: Job) => job.status === "queued" || job.status === "running" || job.status === "waiting_owner";

/** Amazon work still in progress on the shop's laptop. Finished jobs report in the chat instead. */
export function Jobs({ data }: { data: WorkspaceView }) {
  const active = data.jobs.filter(jobActive);
  if (!active.length) return null;
  return (
    <section aria-label="Laptop jobs" className="rounded-xl border border-line bg-surface px-4 py-3">
      <h2 className="text-sm font-semibold">Working on Amazon</h2>
      <ul className="mt-1 divide-y divide-line">
        {active.map((job) => {
          const product = data.passport.products.find((p) => p.id === job.productId)?.name;
          const [label, tone] = STATUS[job.status];
          return (
            <li key={job.id} className="py-2.5 text-sm">
              <p className="flex items-start gap-2">
                <span className="min-w-0 flex-1 font-medium [overflow-wrap:anywhere]">{KIND[job.kind]}{product && <span className="text-muted"> · {product}</span>}</span>
                <Badge tone={tone} dot>{label}</Badge>
              </p>
              {job.steps.length > 0 && <p className="mt-1 text-xs text-muted [overflow-wrap:anywhere]">{job.steps.at(-1)!.text}</p>}
              {job.status === "queued" && <p className="mt-1 text-xs text-muted">Waiting for the shop&apos;s computer; sent again with your next approval or chat message.</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
