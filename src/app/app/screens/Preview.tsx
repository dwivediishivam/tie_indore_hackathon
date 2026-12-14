"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { WorkspaceView } from "@/lib/server/view";
import type { ScreenId } from "../shared";

const WIDTH = { desktop: 1240, phone: 390 } as const;

/** The website, drawn in a real frame so phone and desktop layouts behave as they will for buyers. */
export function Preview({ data, go }: { data: WorkspaceView; go: (s: ScreenId) => void }) {
  const [device, setDevice] = useState<keyof typeof WIDTH>("desktop");
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });

  const send = useCallback(() => frame.current?.contentWindow?.postMessage({ type: "setu-preview", record: data.previewRecord }, location.origin), [data.previewRecord]);
  useEffect(send, [send]);
  // On a phone, start with the phone layout so the text stays readable.
  useEffect(() => { if (innerWidth < 700) setDevice("phone"); }, []);
  useEffect(() => {
    const onReady = (e: MessageEvent) => { if (e.origin === location.origin && e.data?.type === "setu-preview-ready") send(); };
    addEventListener("message", onReady);
    return () => removeEventListener("message", onReady);
  }, [send]);
  useEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  const scale = Math.min(1, size.w / WIDTH[device]) || 1;
  return (
    <section aria-label="Website preview" className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-neutral-200 bg-soft shadow-xs">
      <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 bg-white px-3 py-2">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${data.pending ? "bg-amber-100 text-amber-900" : data.published ? "bg-green-100 text-green-900" : "bg-neutral-100 text-neutral-700"}`}>
          {data.pending ? "Previewing changes" : data.published ? "● Live" : "Draft"}
        </span>
        <span className="min-w-0 flex-1 truncate text-xs text-muted">{data.published ? data.storeUrl : "Your website address appears when you publish"}</span>
        <div className="flex rounded-lg bg-soft p-0.5">{(["desktop", "phone"] as const).map((d) => <button key={d} aria-pressed={device === d} className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors ${device === d ? "bg-white text-ink shadow-xs" : "text-muted hover:text-ink"}`} onClick={() => setDevice(d)}>{d}</button>)}</div>
        <button className="btn-quiet !py-1 text-xs" onClick={() => go("website")}>Design</button>
        {data.published && <a className="btn !py-1 text-xs" href={`/s/${data.slug}`} target="_blank">Open site ↗</a>}
      </div>
      <div ref={box} className="relative min-h-0 flex-1 overflow-hidden">
        <iframe ref={frame} title="Preview of your website" src="/app/preview" onLoad={send}
          className={`absolute top-0 border-0 bg-white ${device === "phone" ? "rounded-t-3xl shadow-lg ring-1 ring-black/5" : ""}`}
          style={{ width: WIDTH[device], height: size.h / scale, transform: `scale(${scale})`, transformOrigin: "top left", left: Math.max(0, (size.w - WIDTH[device] * scale) / 2) }} />
      </div>
    </section>
  );
}
