"use client";

import { ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { fillPage, framePage } from "@/lib/page";
import type { PublicRecord } from "@/lib/schema";
import { palette } from "@/lib/themes";
import { cn, Spinner } from "../ui";
import { Bag } from "./Bag";

/** A page the model designed, in a sandbox with no network or access to this site; its bag buttons reach the real bag by message. */
export function GeneratedSite({ record, preview = false, online = false, sample = false }: { record: PublicRecord; preview?: boolean; online?: boolean; sample?: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [origin, setOrigin] = useState("");
  const [ready, setReady] = useState(false);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [bagOpen, setBagOpen] = useState(false);
  const data = JSON.stringify([record.business, record.products, record.banner, record.faq]);
  // The policy names this site's origin so product photos load, so the document is built in the browser.
  const doc = useMemo(() => (origin ? framePage(fillPage(record.page!.html, record), origin) : ""), [origin, record.page?.html, data]); // eslint-disable-line react-hooks/exhaustive-deps
  const count = Object.values(qty).reduce((sum, n) => sum + n, 0);
  const change = (id: string, by: number) => setQty((q) => ({ ...q, [id]: Math.max(0, Math.min(20, record.products.find((p) => p.id === id)?.quantity ?? 20, (q[id] ?? 0) + by)) }));

  useEffect(() => setOrigin(location.origin), []);
  useEffect(() => {
    setReady(false);
    // A page whose fonts never settle is shown anyway.
    const timer = setTimeout(() => setReady(true), 4000);
    return () => clearTimeout(timer);
  }, [doc]);
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
      const { setu, id } = event.data ?? {};
      if (setu === "ready") setReady(true);
      else if (setu === "bag") setBagOpen(true);
      else if (setu === "add" && record.products.some((p) => p.id === id && p.inStock)) { change(id, 1); setBagOpen(true); }
    };
    addEventListener("message", onMessage);
    return () => removeEventListener("message", onMessage);
  });
  useEffect(() => { frame.current?.contentWindow?.postMessage({ setuCount: count }, "*"); }, [count, ready]);

  return (
    <div className="relative h-[100dvh] w-full bg-white">
      {doc && <iframe ref={frame} title={record.business.name ?? "Shop"} srcDoc={doc} sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
        className={cn("absolute inset-0 size-full border-0 transition-opacity duration-300", ready ? "opacity-100" : "opacity-0")} />}
      {!ready && <div className="absolute inset-0 grid place-items-center" role="status" aria-label="Loading the website"><Spinner className="size-6 text-muted" /></div>}
      {!preview && !sample && (
        <a href={`/verify?slug=${record.slug}`} className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-medium text-ink shadow-md ring-1 ring-black/10 hover:underline">
          <ShieldCheck className="size-3.5" />Signed website · check it
        </a>
      )}
      {bagOpen && <Bag record={record} qty={qty} change={change} clear={() => setQty({})} close={() => setBagOpen(false)} preview={preview} online={online} sample={sample} color={palette(record.business).main} />}
    </div>
  );
}
