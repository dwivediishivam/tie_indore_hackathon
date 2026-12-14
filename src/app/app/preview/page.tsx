"use client";

import { Store } from "lucide-react";
import { useEffect, useState } from "react";
import { Site } from "@/components/site/Site";
import { Spinner } from "@/components/ui";
import type { PublicRecord } from "@/lib/schema";

export default function PreviewFrame() {
  const [record, setRecord] = useState<PublicRecord | null>(null);
  useEffect(() => {
    const onMessage = (e: MessageEvent) => { if (e.origin === location.origin && e.data?.type === "setu-preview") setRecord(e.data.record); };
    addEventListener("message", onMessage);
    window.parent.postMessage({ type: "setu-preview-ready" }, location.origin);
    return () => removeEventListener("message", onMessage);
  }, []);
  if (!record) return <p className="flex items-center justify-center gap-2 p-10 text-sm text-muted"><Spinner />Loading the preview…</p>;
  if (!record.business.name && !record.products.length) return (
    <main className="grid min-h-screen place-items-center bg-canvas p-10 text-center">
      <div className="flex flex-col items-center">
        <span className="grid size-14 place-items-center rounded-full bg-subtle text-muted"><Store aria-hidden className="size-6" /></span>
        <p className="mt-6 font-display text-4xl">Your shop will appear here</p>
        <p className="mt-3 max-w-sm text-muted">Chat with Setu. As you tell it about your business, this page turns into your website.</p>
      </div>
    </main>
  );
  return <Site record={record} preview />;
}
