"use client";

import { useState } from "react";
import { Chip } from "@/components/Chip";
import type { WorkspaceView } from "@/lib/server/view";

export interface PanelProps {
  data: WorkspaceView;
  busy: boolean;
  /** Sends a request that returns the updated workspace. */
  call: (url: string, payload?: unknown) => Promise<boolean>;
  propose: (commands: unknown[]) => Promise<boolean>;
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState("");
  return (
    <button className="btn-quiet text-xs" onClick={async () => {
      try { await navigator.clipboard.writeText(text); setDone("Copied"); } catch { setDone("Select and copy manually"); }
      setTimeout(() => setDone(""), 2000);
    }}>{done || label}</button>
  );
}

export const downloadHref = (text: string) => `data:text/plain;charset=utf-8,${encodeURIComponent(text)}`;

export function Export({ title, text, link, file }: { title: string; text: string; link?: string; file?: string }) {
  return (
    <div className="rounded-xl border p-3">
      <p className="text-sm"><Chip kind="EXPORT" /> <b>{title}</b></p>
      <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded-lg bg-soft p-2 text-xs">{text}</pre>
      <div className="mt-2 flex gap-2">
        <CopyButton text={text} />
        {link && <a className="btn-quiet text-xs" href={link} target="_blank" rel="noreferrer">Open in WhatsApp</a>}
        {file && <a className="btn-quiet text-xs" download={file} href={downloadHref(text)}>Download</a>}
      </div>
    </div>
  );
}
