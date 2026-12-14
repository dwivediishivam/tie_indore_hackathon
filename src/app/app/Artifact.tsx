"use client";
import { useEffect, useRef, useState } from "react";

/** The assistant's HTML, in an opaque-origin sandbox with no network, so it cannot reach the owner's session or send data out. */
export function Artifact({ title, html }: { title: string; html: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(260);
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source === frame.current?.contentWindow && typeof event.data?.setuHeight === "number") setHeight(Math.min(1200, Math.max(80, Math.ceil(event.data.setuHeight))));
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  return (
    <figure className="w-full max-w-[640px] overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
      <figcaption className="border-b border-line px-4 py-2.5 text-sm font-semibold">{title}</figcaption>
      <iframe ref={frame} title={title} sandbox="allow-scripts" srcDoc={documentFor(html)} className="block w-full" style={{ height }} />
    </figure>
  );
}

const CSP = "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:; form-action 'none'";
const MEASURE = `<script>const post=()=>parent.postMessage({setuHeight:document.documentElement.scrollHeight},"*");new ResizeObserver(post).observe(document.documentElement);addEventListener("load",post)</script>`;

function documentFor(html: string) {
  // Meta tags are dropped so the artifact cannot redirect itself or relax the policy.
  const body = html.replace(/<meta\b[^>]*>/gi, "");
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP}"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;padding:16px;font-family:system-ui,sans-serif;color:#15120f;background:#fff}</style></head><body>${body}${MEASURE}</body></html>`;
}
