"use client";

import { useState } from "react";
import type { WorkspaceView } from "@/lib/server/view";

export type ScreenId = "build" | "products" | "website" | "marketing" | "orders" | "connections" | "data";

export interface PanelProps {
  data: WorkspaceView;
  busy: boolean;
  /** Sends a request that returns the updated workspace. */
  call: (url: string, payload?: unknown) => Promise<boolean>;
  /** Prepares changes. Nothing is saved until the owner applies the preview. */
  propose: (commands: unknown[], add?: boolean) => Promise<boolean>;
  go: (screen: ScreenId) => void;
  /** Sends a chat message, with photos the owner attached. */
  say: (message: string, images?: string[]) => Promise<boolean>;
}

/** For requests that return their own result instead of the workspace. */
export async function post<T>(url: string, payload: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  } catch { throw new Error("Could not reach the server."); }
  const json = await res.json().catch(() => ({ error: "Something went wrong." }));
  if (!res.ok) throw new Error(json.error);
  return json as T;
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

export const downloadHref = (text: string, type = "text/plain") => `data:${type};charset=utf-8,${encodeURIComponent(text)}`;

export function Header({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="font-display text-2xl font-semibold sm:text-3xl">{title}</h1>
      {children && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{children}</p>}
    </div>
  );
}
