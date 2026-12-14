"use client";

import { ExternalLink, Monitor, Palette, Smartphone } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Badge, Button, buttonClass, cn, Segmented, Spinner } from "@/components/ui";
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
    <section aria-label="Website preview" className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-line bg-subtle shadow-xs">
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface px-3 py-2">
        {data.pending ? <Badge tone="warning" dot>Previewing changes</Badge> : data.published ? <Badge tone="success" dot>Live</Badge> : <Badge>Draft</Badge>}
        <span className="min-w-0 flex-1 truncate text-xs text-muted">{data.published ? data.storeUrl : "Your website address appears when you publish"}</span>
        <Segmented size="sm" label="Preview size" value={device} onChange={setDevice} options={[["desktop", <><Monitor /><span className="sr-only sm:not-sr-only">Desktop</span></>], ["phone", <><Smartphone /><span className="sr-only sm:not-sr-only">Phone</span></>]]} />
        <Button size="sm" onClick={() => go("website")}><Palette />Design</Button>
        {data.published && <a className={buttonClass({ variant: "primary", size: "sm" })} href={`/s/${data.slug}`} target="_blank"><ExternalLink />Open site</a>}
      </div>
      <div ref={box} className="relative min-h-0 flex-1 overflow-hidden">
        {data.designing && (
          <div role="status" className="absolute inset-0 z-10 grid place-items-center bg-surface p-6 text-center">
            <div className="flex max-w-sm flex-col items-center">
              <Spinner className="size-7 text-brand" />
              <p className="mt-4 font-display text-2xl font-semibold">Designing your website</p>
              <p className="mt-2 text-sm text-muted">Claude is writing a website made for your business. It appears here, finished, in one to two minutes.</p>
            </div>
          </div>
        )}
        <iframe ref={frame} title="Preview of your website" src="/app/preview" onLoad={send}
          className={cn("absolute top-0 border-0 bg-white", device === "phone" && "rounded-t-3xl shadow-lg ring-1 ring-ink/10")}
          style={{ width: WIDTH[device], height: size.h / scale, transform: `scale(${scale})`, transformOrigin: "top left", left: Math.max(0, (size.w - WIDTH[device] * scale) / 2) }} />
      </div>
    </section>
  );
}
