"use client";

import { ArrowRight, Check, ListChecks } from "lucide-react";
import { Button, cn } from "@/components/ui";
import type { PanelProps } from "./shared";

export function ProposalCard({ data, busy, call, compact = false }: Pick<PanelProps, "data" | "busy" | "call"> & { compact?: boolean }) {
  const pending = data.pending;
  if (!pending) return null;
  const decide = (approved: boolean) => call("/api/decision", { proposalId: pending.id, approved });
  const publishing = pending.commands.some((c) => c.type === "publish");
  const count = pending.preview.length;
  return (
    <section className="rounded-xl border border-warning/30 bg-surface p-4 shadow-lg shadow-ink/10" aria-label="Changes waiting for approval">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <span className="grid size-6 place-items-center rounded-full bg-warning-soft text-warning"><ListChecks aria-hidden className="size-3.5" /></span>
        {count} change{count > 1 ? "s" : ""} ready for you to check
      </p>
      <ul className={cn("mt-3 space-y-2.5 overflow-y-auto pr-1", compact ? "max-h-28" : "max-h-40 sm:max-h-52")}>
        {pending.preview.map((c, i) => (
          <li key={i} className="flex gap-3 text-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {c.image && <img src={c.image} alt="" className="size-10 shrink-0 rounded-md object-cover" />}
            <span className="min-w-0 [overflow-wrap:anywhere]">
              <span className="block text-xs text-muted">{c.label}</span>
              {c.before !== "not set" && c.before !== "none" && <><span className="text-muted line-through">{c.before}</span> <ArrowRight role="img" aria-label="becomes" className="inline size-3.5 align-[-2px] text-muted" /> </>}
              <span className="font-semibold">{c.after}</span>
            </span>
          </li>
        ))}
      </ul>
      {data.published && <p className="mt-3 text-xs text-muted">Applying updates your live website.</p>}
      <div className="mt-3 flex gap-2">
        <Button variant="primary" className="flex-1" disabled={busy} onClick={() => decide(true)}><Check aria-hidden />{publishing ? "Apply and go live" : "Apply"}</Button>
        <Button disabled={busy} onClick={() => decide(false)}>Discard</Button>
      </div>
    </section>
  );
}
