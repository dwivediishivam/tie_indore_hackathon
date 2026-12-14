"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui";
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
  } catch { throw new Error("Could not reach the server, so nothing changed. Check your internet and try again."); }
  const json = await res.json().catch(() => ({ error: "The server had a problem or took too long, so nothing changed. Please try again." }));
  if (!res.ok) throw new Error(json.error);
  return json as T;
}

export function CopyButton({ text, label = "Copy", size = "md" }: { text: string; label?: string; size?: "sm" | "md" }) {
  const [done, setDone] = useState("");
  return (
    <Button size={size} onClick={async () => {
      try { await navigator.clipboard.writeText(text); setDone("Copied"); } catch { setDone("Select and copy manually"); }
      setTimeout(() => setDone(""), 2000);
    }}>{done === "Copied" ? <Check aria-hidden /> : <Copy aria-hidden />}<span aria-live="polite">{done || label}</span></Button>
  );
}

export const downloadHref = (text: string, type = "text/plain") => `data:${type};charset=utf-8,${encodeURIComponent(text)}`;

/** Why a publish button is disabled while changes wait. */
export const WAITING = "Apply or discard the waiting changes first.";
