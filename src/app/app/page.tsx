"use client";

import Link from "next/link";
import { Blocks, Ellipsis, ExternalLink, type LucideIcon, Megaphone, MessageCircle, Package, Receipt, RefreshCw, Shield, Store } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Badge, Button, buttonClass, cn, Logo, Spinner } from "@/components/ui";
import { Dialog } from "@/components/ui/dialog";
import type { WorkspaceView } from "@/lib/server/view";
import { jobActive } from "./Jobs";
import { ProposalCard } from "./Proposal";
import type { PanelProps, ScreenId } from "./shared";
import { Build } from "./screens/Build";
import { Connections } from "./screens/Connections";
import { Marketing } from "./screens/Marketing";
import { DataScreen } from "./screens/More";
import { Orders } from "./screens/Orders";
import { Products } from "./screens/Products";
import { Website } from "./screens/Website";

type NavItem = { id: ScreenId; label: string; icon: LucideIcon };
const GROUPS: [string, NavItem[]][] = [
  ["Your shop", [{ id: "build", label: "Chat", icon: MessageCircle }, { id: "products", label: "Products", icon: Package }, { id: "website", label: "Website", icon: Store }]],
  ["Sell and grow", [{ id: "orders", label: "Orders", icon: Receipt }, { id: "marketing", label: "Marketing", icon: Megaphone }, { id: "connections", label: "Apps & services", icon: Blocks }]],
];
const DATA: NavItem = { id: "data", label: "Your data", icon: Shield };
const NAV = [...GROUPS.flatMap(([, items]) => items), DATA];
/** Bottom tab bar on phones; the rest sit under More. */
const TABS: ScreenId[] = ["build", "products", "website", "orders"];
const SCREENS = { products: Products, website: Website, marketing: Marketing, orders: Orders, connections: Connections, data: DataScreen };

export default function App() {
  const [data, setData] = useState<WorkspaceView | null>(null);
  const [screen, setScreen] = useState<ScreenId>("build");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState("");
  const [more, setMore] = useState(false);
  const calls = useRef(0);

  const call = useCallback(async (url: string, payload?: unknown) => {
    calls.current++;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(url, payload ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) } : { cache: "no-store" });
      const json = await res.json().catch(() => ({ error: "The server had a problem or took too long, so nothing changed. Please try again." }));
      if (!res.ok) {
        // The server said no, often because the screen is out of date (for example, a change already applied elsewhere), so refresh it.
        void fetch("/api/workspace", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((fresh) => fresh && setData(fresh)).catch(() => {});
        throw new Error(json.error);
      }
      setData(json);
      return true;
    } catch (e) {
      setError(e instanceof TypeError ? "Could not reach the server, so nothing changed. Check your internet and try again." : e instanceof Error ? e.message : "Something went wrong.");
      return false;
    } finally {
      setBusy(false);
    }
  }, []);
  const propose = useCallback((commands: unknown[], add = false) => call("/api/propose", { commands, add }), [call]);
  const say = useCallback(async (message: string, images?: string[]) => {
    setSending(message);
    const sent = await call("/api/chat", { message, ...(images?.length ? { images } : {}) });
    setSending("");
    return sent;
  }, [call]);
  const go = useCallback((next: ScreenId) => {
    setScreen(next);
    setMore(false);
    setError("");
    history.replaceState(null, "", next === "build" ? "/app" : `/app#${next}`);
    document.getElementById("screen")?.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const wanted = location.hash.slice(1) as ScreenId;
    if (NAV.some(({ id }) => id === wanted)) setScreen(wanted);
    void call("/api/workspace");
  }, [call]);

  const working = Boolean(data?.jobs.some(jobActive) || data?.designing);
  // Quiet refresh while the laptop works or a design is being written: no busy flag, and a reply that lands after an owner action started is stale.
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
    <main className="grid min-h-screen place-items-center bg-canvas p-6 text-center">
      <div className="flex flex-col items-center gap-4">
        <Logo compact />
        {error ? (
          <>
            <Alert>{error}</Alert>
            <Button variant="primary" onClick={() => call("/api/workspace")}><RefreshCw aria-hidden />Retry</Button>
          </>
        ) : <p className="flex items-center gap-2 text-sm text-muted"><Spinner />Opening your shop…</p>}
      </div>
    </main>
  );

  const props: PanelProps = { data, busy, call, propose, go, say };
  const newOrders = data.orders.filter((o) => o.status === "new" && o.method !== "simulated").length;
  const Screen = screen === "build" ? null : SCREENS[screen];
  const shopName = data.draft.business.name ?? "Your new shop";
  const status = data.published ? <Badge tone="success" dot>Live</Badge> : <Badge>Draft</Badge>;
  const count = (id: ScreenId) => (id === "orders" && newOrders > 0 ? newOrders : 0);

  return (
    <div className="app-shell relative flex h-[100dvh] flex-col overflow-hidden bg-canvas lg:flex-row">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-surface px-4 lg:hidden">
        <Link href="/" aria-label="Vyapar Setu home"><Logo compact /></Link>
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">{shopName}</p>
        {status}
        {data.published && <a className={buttonClass({ variant: "ghost", size: "sm", icon: true })} href={`/s/${data.slug}`} target="_blank" aria-label="Open your website"><ExternalLink aria-hidden /></a>}
      </header>

      <nav aria-label="App sections" className="order-2 shrink-0 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:order-1 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-t-0 lg:pb-0">
        <Link href="/" className="hidden h-16 items-center px-5 lg:flex"><Logo /></Link>
        <div className="hidden flex-1 flex-col gap-6 overflow-y-auto px-3 py-2 lg:flex">
          {GROUPS.map(([group, items]) => (
            <div key={group}>
              <p className="px-3 pb-1.5 text-xs font-medium text-faint">{group}</p>
              <ul className="space-y-0.5">{items.map((item) => <li key={item.id}><SideItem item={item} current={screen === item.id} count={count(item.id)} onClick={() => go(item.id)} /></li>)}</ul>
            </div>
          ))}
        </div>
        <div className="hidden border-t border-line p-3 lg:block">
          <SideItem item={DATA} current={screen === "data"} onClick={() => go("data")} />
          <div className="mt-2 rounded-lg bg-canvas px-3 py-2.5">
            <div className="flex items-center justify-between gap-2"><p className="min-w-0 truncate text-sm font-semibold">{shopName}</p>{status}</div>
            {data.published
              ? <a className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-muted underline-offset-2 hover:text-ink hover:underline" href={`/s/${data.slug}`} target="_blank">Open website<ExternalLink aria-hidden className="size-3" /></a>
              : null}
          </div>
        </div>
        <ul className="grid grid-cols-5 lg:hidden">
          {NAV.filter(({ id }) => TABS.includes(id)).map((item) => <li key={item.id}><TabItem item={item} current={screen === item.id} count={count(item.id)} onClick={() => go(item.id)} /></li>)}
          <li><TabItem item={{ id: screen, label: "More", icon: Ellipsis }} current={!TABS.includes(screen)} menu onClick={() => setMore(true)} /></li>
        </ul>
      </nav>

      <Dialog open={more} onOpenChange={setMore} title="More" layout="bottom">
        <ul className="space-y-1">
          {NAV.filter(({ id }) => !TABS.includes(id)).map((item) => <li key={item.id}><SideItem item={item} current={screen === item.id} onClick={() => go(item.id)} /></li>)}
          {data.published && <li><a className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted hover:bg-subtle hover:text-ink" href={`/s/${data.slug}`} target="_blank"><ExternalLink aria-hidden className="size-5" />Open your website</a></li>}
        </ul>
      </Dialog>

      <main id="screen" className={cn("relative order-1 min-h-0 min-w-0 flex-1 overscroll-contain lg:order-2", screen === "build" ? "overflow-hidden" : "overflow-y-auto")}>
        {!Screen ? <Build {...props} error={error} sending={sending} /> : (
          <div className={cn("mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8", data.pending ? "pb-72 lg:pb-56" : "pb-16")}>
            {error && !data.pending && <Alert className="mb-4">{error}</Alert>}
            <Screen {...props} />
            {data.pending && (
              <div className="fixed inset-x-3 bottom-[calc(4rem+env(safe-area-inset-bottom)+0.75rem)] z-40 space-y-2 lg:inset-x-auto lg:bottom-4 lg:right-4 lg:w-[420px]">
                {error && <Alert className="shadow-lg">{error}</Alert>}
                <ProposalCard data={data} busy={busy} call={call} compact />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function SideItem({ item: { label, icon: Icon }, current, count = 0, onClick }: { item: NavItem; current: boolean; count?: number; onClick: () => void }) {
  return (
    <button aria-current={current ? "page" : undefined} onClick={onClick}
      className={cn("flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors", current ? "bg-brand-soft text-deep" : "text-muted hover:bg-subtle hover:text-ink")}>
      <Icon aria-hidden className={cn("size-5 shrink-0", current ? "text-brand" : "")} />
      <span className="truncate">{label}</span>
      {count > 0 && <span className="ml-auto min-w-5 rounded-full bg-brand px-1.5 text-center text-xs font-semibold leading-5 text-white tabular-nums">{count}</span>}
    </button>
  );
}

function TabItem({ item: { label, icon: Icon }, current, count = 0, menu = false, onClick }: { item: NavItem; current: boolean; count?: number; menu?: boolean; onClick: () => void }) {
  return (
    <button aria-current={current && !menu ? "page" : undefined} aria-haspopup={menu ? "dialog" : undefined} onClick={onClick}
      className={cn("relative flex h-16 w-full flex-col items-center justify-center gap-1 text-xs font-medium transition-colors", current ? "text-brand" : "text-muted hover:text-ink")}>
      <Icon aria-hidden className="size-5" />
      {label}
      {count > 0 && <span className="absolute left-1/2 top-2 ml-1.5 min-w-4 rounded-full bg-brand px-1 text-center text-xs font-semibold leading-4 text-white tabular-nums">{count}</span>}
    </button>
  );
}
