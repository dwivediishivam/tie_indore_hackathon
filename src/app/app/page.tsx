"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Buta } from "@/components/motifs";
import type { WorkspaceView } from "@/lib/server/view";
import { jobActive } from "./Jobs";
import { ProposalCard } from "./Proposal";
import type { PanelProps, ScreenId } from "./shared";
import { Build } from "./screens/Build";
import { Connections } from "./screens/Connections";
import { Marketing } from "./screens/Marketing";
import { Money } from "./screens/Money";
import { Compliance, DataScreen, Documents } from "./screens/More";
import { Orders } from "./screens/Orders";
import { Products } from "./screens/Products";
import { Website } from "./screens/Website";

const NAV: [ScreenId, string][] = [
  ["build", "Chat & preview"], ["products", "Products & photos"], ["website", "Website"], ["marketing", "Marketing"],
  ["orders", "Orders"], ["money", "Money & banking"], ["connections", "Connections"], ["compliance", "Compliance"],
  ["documents", "Documents"], ["data", "Trust & data"],
];
const SCREENS = { products: Products, website: Website, marketing: Marketing, orders: Orders, money: Money, connections: Connections, compliance: Compliance, documents: Documents, data: DataScreen };

export default function App() {
  const [data, setData] = useState<WorkspaceView | null>(null);
  const [screen, setScreen] = useState<ScreenId>("build");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState("");
  const calls = useRef(0);

  const call = useCallback(async (url: string, payload?: unknown) => {
    calls.current++;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(url, payload ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) } : { cache: "no-store" });
      const json = await res.json().catch(() => ({ error: "Something went wrong." }));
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
  const propose = useCallback((commands: unknown[], add = false) => call("/api/propose", { commands, add }), [call]);
  const say = useCallback(async (message: string) => {
    setSending(message);
    const sent = await call("/api/chat", { message });
    setSending("");
    return sent;
  }, [call]);
  const go = useCallback((next: ScreenId) => {
    setScreen(next);
    setError("");
    history.replaceState(null, "", next === "build" ? "/app" : `/app#${next}`);
    document.getElementById("screen")?.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const wanted = location.hash.slice(1) as ScreenId;
    if (NAV.some(([id]) => id === wanted)) setScreen(wanted);
    void call("/api/workspace");
  }, [call]);

  const working = Boolean(data?.jobs.some(jobActive));
  // Quiet refresh while the laptop works: no busy flag, and a reply that lands after an owner action started is stale.
  useEffect(() => {
    if (!working || busy) return;
    const timer = setInterval(async () => {
      const mark = calls.current;
      const res = await fetch("/api/workspace", { cache: "no-store" }).catch(() => null);
      const json = res?.ok ? await res.json().catch(() => null) : null;
      if (json && calls.current === mark) setData(json);
    }, 2000);
    return () => clearInterval(timer);
  }, [working, busy]);

  if (!data) return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div><Buta className="mx-auto size-10 animate-spin text-brand [animation-duration:3s]" /><p className="mt-3 text-sm text-muted">{error || "Opening your shop…"}</p>{error && <button className="btn mt-3" onClick={() => call("/api/workspace")}>Retry</button>}</div>
    </main>
  );

  const props: PanelProps = { data, busy, call, propose, go, say };
  const newOrders = data.orders.filter((o) => o.status === "new" && o.method !== "simulated").length;
  const Screen = screen === "build" ? null : SCREENS[screen];
  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[#f6f1e8] lg:flex-row">
      <nav aria-label="App sections" className="order-2 flex shrink-0 flex-col border-t border-neutral-200 bg-white lg:order-1 lg:w-60 lg:border-r lg:border-t-0">
        <Link href="/" className="hidden items-center gap-2 px-5 py-4 font-display text-xl font-semibold lg:flex"><Buta className="size-6 text-brand" />Vyapar <span className="text-brand">Setu</span></Link>
        <div className="flex gap-1 overflow-x-auto p-2 lg:flex-1 lg:flex-col lg:overflow-y-auto lg:px-3">
          {NAV.map(([id, label]) => (
            <button key={id} aria-current={screen === id ? "page" : undefined} onClick={() => go(id)}
              className={`flex shrink-0 flex-col items-center gap-0.5 rounded-[4px] px-3 py-2 text-xs font-bold lg:flex-row lg:gap-3 lg:py-2.5 lg:text-sm ${screen === id ? "bg-brand text-white" : "text-ink hover:bg-soft"}`}>
              <span className="whitespace-nowrap">{label}</span>
              {id === "orders" && newOrders > 0 && <span className="rounded-full bg-amber-400 px-1.5 text-[10px] text-ink lg:ml-auto">{newOrders}</span>}
            </button>
          ))}
        </div>
        <div className="hidden border-t p-4 text-xs lg:block">
          <a className="mb-3 block font-bold underline" href="/deck/Vyapar_Setu_BUILD2036_Deck.pdf" target="_blank">Pitch deck (PDF)</a>
          <p className="truncate font-semibold">{data.draft.business.name ?? "Your new shop"}</p>
          {data.published ? <a className="text-green-800 underline" href={`/s/${data.slug}`} target="_blank">● Live, open website</a> : <p className="text-muted">Not published yet</p>}
          <p className="mt-2 text-[10px] text-muted">Prototype by Team Spambots. Not a government service.</p>
        </div>
      </nav>
      <main id="screen" className={`order-1 min-h-0 min-w-0 flex-1 lg:order-2 ${screen === "build" ? "overflow-hidden" : "overflow-y-auto"}`}>
        {!Screen ? <Build {...props} error={error} sending={sending} /> : (
          <div className="mx-auto max-w-6xl p-4 pb-40 sm:p-6 sm:pb-40">
            {error && <p role="alert" className="mb-3 rounded-xl bg-red-100 p-3 text-sm text-deep">{error}</p>}
            <Screen {...props} />
            {data.pending && <div className="fixed bottom-20 right-3 z-40 w-[min(420px,calc(100vw-1.5rem))] lg:bottom-4 lg:right-4"><ProposalCard data={data} busy={busy} call={call} compact /></div>}
          </div>
        )}
      </main>
    </div>
  );
}
