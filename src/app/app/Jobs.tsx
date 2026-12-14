"use client";

import type { WorkspaceView } from "@/lib/server/view";

type Job = WorkspaceView["jobs"][number];

const KIND: Record<Job["kind"], string> = {
  import: "Read your Amazon catalogue", add_product: "Add product on Amazon", update_price: "Update price on Amazon",
  update_stock: "Update stock on Amazon", update_title: "Update title on Amazon", update_description: "Update description on Amazon",
};
const STATUS: Record<Job["status"], [string, string]> = {
  queued: ["queued", "bg-neutral-100 text-neutral-700"], running: ["running", "bg-blue-100 text-blue-900"],
  waiting_owner: ["waiting", "bg-amber-100 text-amber-900"], done: ["done", "bg-green-100 text-green-900"], failed: ["failed", "bg-red-100 text-deep"],
};

export const jobActive = (job: Job) => job.status === "queued" || job.status === "running" || job.status === "waiting_owner";

/** Amazon work still in progress on the shop's laptop. Finished jobs report in the chat instead. */
export function Jobs({ data }: { data: WorkspaceView }) {
  const active = data.jobs.filter(jobActive);
  if (!active.length) return null;
  return (
    <section aria-label="Laptop jobs" className="rounded-xl border border-neutral-200 bg-white p-3">
      <h2 className="text-sm font-semibold">Working on Amazon</h2>
      <ul className="mt-1 divide-y divide-neutral-100">
        {active.map((job) => {
          const product = data.passport.products.find((p) => p.id === job.productId)?.name;
          const [label, tone] = STATUS[job.status];
          return (
            <li key={job.id} className="py-2 text-sm">
              <p className="flex items-start gap-2">
                <span className="min-w-0 flex-1 font-medium [overflow-wrap:anywhere]">{KIND[job.kind]}{product && <span className="text-muted"> · {product}</span>}</span>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`}>{label}</span>
              </p>
              {job.steps.length > 0 && <p className="mt-0.5 text-xs text-muted [overflow-wrap:anywhere]">{job.steps.at(-1)!.text}</p>}
              {job.status === "queued" && <p className="mt-1 text-xs text-muted">Waiting for the shop&apos;s computer; sent again with your next approval or chat message.</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
