"use client";

import type { PanelProps } from "./shared";

export function ProposalCard({ data, busy, call, compact = false }: Pick<PanelProps, "data" | "busy" | "call"> & { compact?: boolean }) {
  const pending = data.pending;
  if (!pending) return null;
  const decide = (approved: boolean) => call("/api/decision", { proposalId: pending.id, approved });
  const publishing = pending.commands.some((c) => c.type === "publish");
  return (
    <div className="rounded-xl border border-brand/35 bg-white p-4 shadow-lg shadow-black/5" aria-label="Changes waiting for approval">
      <p className="text-sm font-semibold">{pending.preview.length} change{pending.preview.length > 1 ? "s" : ""} ready for you to check</p>
      <ul className={`mt-3 space-y-2.5 overflow-y-auto pr-1 ${compact ? "max-h-28" : "max-h-52"}`}>
        {pending.preview.map((c, i) => (
          <li key={i} className="flex gap-3 text-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {c.image && <img src={c.image} alt="" className="size-10 shrink-0 rounded-md object-cover" />}
            <span className="min-w-0 [overflow-wrap:anywhere]"><span className="text-xs font-medium text-muted">{c.label}</span><br />
              {c.before !== "not set" && c.before !== "none" && <><span className="text-muted line-through">{c.before}</span> <span aria-label="becomes">→</span> </>}
              <span className="font-semibold">{c.after}</span></span>
          </li>
        ))}
      </ul>
      {data.published && <p className="mt-2 text-xs text-muted">Applying updates your live website.</p>}
      <div className="mt-3 flex gap-2">
        <button className="btn flex-1" disabled={busy} onClick={() => decide(true)}>{publishing ? "Apply and go live" : "Apply"}</button>
        <button className="btn-quiet" disabled={busy} onClick={() => decide(false)}>Discard</button>
      </div>
    </div>
  );
}
