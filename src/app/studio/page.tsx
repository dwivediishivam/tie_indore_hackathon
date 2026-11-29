"use client";

import { useCallback, useEffect, useState } from "react";
import type { WorkspaceView } from "@/lib/server/view";
import { ChatPanel } from "./ChatPanel";
import { ConnectPanel } from "./ConnectPanel";
import { CreatePanel } from "./CreatePanel";
import { DocsPanel } from "./DocsPanel";
import { ActivityPanel, ChecklistPanel, SharePanel } from "./InfoPanels";
import { OrdersPanel } from "./OrdersPanel";
import { PassportPanel } from "./PassportPanel";

const PANELS = {
  Store: PassportPanel, Create: CreatePanel, Share: SharePanel, Connect: ConnectPanel,
  Checklist: ChecklistPanel, Docs: DocsPanel, Orders: OrdersPanel, Activity: ActivityPanel,
};

export default function Studio() {
  const [data, setData] = useState<WorkspaceView | null>(null);
  const [tab, setTab] = useState<keyof typeof PANELS>("Store");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const call = useCallback(async (url: string, payload?: unknown) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(url, payload ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) } : { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setData(json);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not reach the server.");
      return false;
    } finally {
      setBusy(false);
    }
  }, []);
  const propose = useCallback((commands: unknown[]) => call("/api/propose", { commands }), [call]);

  useEffect(() => { void call("/api/workspace"); }, [call]);

  if (!data) return (
    <main className="mx-auto max-w-6xl px-4 py-16 text-sm text-muted">
      {error ? <>{error} <button className="btn-quiet ml-2" onClick={() => call("/api/workspace")}>Retry</button></> : "Opening your workspace…"}
    </main>
  );

  const Panel = PANELS[tab];
  const props = { data, busy, call, propose };
  const newOrders = data.orders.filter((o) => o.status === "new" && o.method !== "simulated").length;
  return (
    <main className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-4 px-4 py-4 lg:grid-cols-2">
      <ChatPanel {...props} error={error} />
      <section className="card min-w-0">
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-soft p-1" role="tablist">
          {(Object.keys(PANELS) as (keyof typeof PANELS)[]).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} className={`shrink-0 grow rounded-lg px-2.5 py-1.5 text-sm font-medium ${tab === t ? "bg-white shadow-sm" : "text-muted"}`} onClick={() => setTab(t)}>
              {t}{t === "Orders" && newOrders > 0 && <span className="ml-1 rounded-full bg-brand px-1.5 text-[10px] text-white">{newOrders}</span>}
            </button>
          ))}
        </div>
        <div className="mt-4" role="tabpanel"><Panel {...props} /></div>
      </section>
    </main>
  );
}
