"use client";

import { Badge, Spinner } from "@/components/ui";
import type { WorkspaceView } from "@/lib/server/view";

type Job = WorkspaceView["jobs"][number];

const KIND: Record<Job["kind"], string> = {
  import: "Read your Amazon catalogue", add_product: "Add product on Amazon", update_price: "Update price on Amazon",
  update_stock: "Update stock on Amazon", update_title: "Update title on Amazon", update_description: "Update description on Amazon",
};
const STATUS: Record<Job["status"], [string, "neutral" | "info" | "warning" | "success" | "danger"]> = {
  queued: ["Starting", "neutral"], running: ["Working", "info"], waiting_owner: ["Waiting for you", "warning"], done: ["Done", "success"], failed: ["Failed", "danger"],
};
// What the owner sees while it runs; how the work is done stays out of view.
const DOING: Record<Job["kind"], string> = {
  import: "Checking your Amazon store…", add_product: "Adding it on Amazon…", update_price: "Updating the price on Amazon…",
  update_stock: "Updating stock on Amazon…", update_title: "Updating the title on Amazon…", update_description: "Updating the description on Amazon…",
};

export const jobActive = (job: Job) => job.status === "queued" || job.status === "running" || job.status === "waiting_owner";

/** Amazon work still in progress. Finished jobs report in the chat instead. */
export function Jobs({ data }: { data: WorkspaceView }) {
  const active = data.jobs.filter(jobActive);
  if (!active.length) return null;
  return (
    <section aria-label="Amazon work in progress" className="rounded-xl border border-line bg-surface px-4 py-3">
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
              {job.status === "waiting_owner"
                ? <p className="mt-1 text-xs text-muted">Answer the question in the chat to continue.</p>
                : <p className="mt-1 flex items-center gap-1.5 text-xs text-muted"><Spinner className="size-3.5" />{DOING[job.kind]}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
