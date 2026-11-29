"use client";

import { useEffect, useState } from "react";
import { Site } from "@/components/site/Site";
import type { PublicRecord } from "@/lib/schema";

export default function PreviewFrame() {
  const [record, setRecord] = useState<PublicRecord | null>(null);
  useEffect(() => {
    const onMessage = (e: MessageEvent) => { if (e.origin === location.origin && e.data?.type === "setu-preview") setRecord(e.data.record); };
    addEventListener("message", onMessage);
    window.parent.postMessage({ type: "setu-preview-ready" }, location.origin);
    return () => removeEventListener("message", onMessage);
  }, []);
  if (!record) return <p className="p-10 text-center text-sm text-muted">Loading the preview…</p>;
  if (!record.business.name && !record.products.length) return (
    <main className="grid min-h-screen place-items-center bg-[#fbf6ec] p-10 text-center">
      <div><p className="font-display text-4xl font-semibold text-deep">Your shop will appear here</p><p className="mx-auto mt-3 max-w-sm text-muted">Chat with Setu. As you tell it about your business, this page turns into your website.</p></div>
    </main>
  );
  return <Site record={record} preview />;
}
