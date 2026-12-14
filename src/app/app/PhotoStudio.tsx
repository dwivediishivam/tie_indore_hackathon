"use client";

import { useState } from "react";
import { Compare } from "@/components/Compare";
import { post, type PanelProps } from "./shared";

export const SCENE_OPTIONS = [["studio", "Clean studio"], ["daylight", "Window daylight"], ["wood", "Teak table"], ["linen", "Linen flat lay"], ["festive", "Festive"]] as const;

/** Raw photo → studio shot, compared with a slider. The owner picks which one to use. */
export function PhotoStudio({ data, raw, productId, onDone, busy, propose }: Pick<PanelProps, "data" | "busy" | "propose"> & { raw: string; productId?: string; onDone: () => void }) {
  const products = data.draft.products;
  const [target, setTarget] = useState(productId ?? products.find((p) => !p.photo)?.id ?? products[0]?.id ?? "");
  const [scene, setScene] = useState<string>("studio");
  const [result, setResult] = useState("");
  const [status, setStatus] = useState("");
  const working = status.startsWith("Styling");

  async function enhance() {
    setStatus("Styling your photo… about 10 seconds.");
    try {
      setResult((await post<{ path: string }>("/api/enhance", { path: raw, scene })).path);
      setStatus("");
    } catch (e) { setStatus(e instanceof Error ? e.message : "Could not style this photo."); }
  }

  async function use(styled: boolean) {
    const command = { type: "set_photo", productId: target, photo: styled ? result : raw, ...(styled ? { original: raw, aiPhoto: true } : {}) };
    if (await propose([command], true)) onDone();
  }

  /* eslint-disable @next/next/no-img-element */
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-3">
      {result ? (
        <figure>
          <Compare real={raw} ai={result} name="your product" className="rounded-xl" />
          <figcaption className="mt-1 text-center text-xs text-muted">Drag to compare. Check the pattern and colours match.</figcaption>
        </figure>
      ) : (
        <div className={`grid gap-2 ${data.imageModel ? "grid-cols-2" : "grid-cols-1 sm:w-1/2"}`}>
          <figure><img src={raw} alt="Your original photo" className="aspect-square w-full rounded-xl bg-soft object-cover" /><figcaption className="mt-1 text-center text-xs text-muted">Your photo</figcaption></figure>
          {data.imageModel && (
            <figure>
              <div className={`grid aspect-square place-items-center rounded-xl bg-soft p-3 text-center text-xs text-muted ${working ? "animate-pulse" : ""}`}>{working ? "Setting up the studio…" : "Studio photo appears here"}</div>
              <figcaption className="mt-1 text-center text-xs text-muted">AI-styled</figcaption>
            </figure>
          )}
        </div>
      )}
      {products.length === 0 ? <p className="mt-3 text-sm">Add a product first. In the chat, say for example: “Add cotton dupatta 850 rupees per piece”.</p> : (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select className="field w-auto min-w-0 flex-1" aria-label="Which product is this?" value={target} onChange={(e) => setTarget(e.target.value)}>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          {data.imageModel && <select className="field w-auto" aria-label="Studio scene" value={scene} onChange={(e) => setScene(e.target.value)}>{SCENE_OPTIONS.map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select>}
        </div>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        {data.imageModel && <button className={result ? "btn-quiet" : "btn"} disabled={working || busy} onClick={enhance}>{result ? "Try again" : "Make studio photo"}</button>}
        {result && <button className="btn" disabled={busy || !target} onClick={() => use(true)}>Use studio photo</button>}
        <button className="btn-quiet" disabled={busy || !target || working} onClick={() => use(false)}>Use my original</button>
        <button className="ml-auto text-xs text-muted underline" onClick={onDone}>Close</button>
      </div>
      {status && <p role="status" className="mt-2 text-sm">{status}</p>}
    </div>
  );
}

/** Picks files, uploads them untouched apart from resizing, and hands back their addresses. */
export function UploadButton({ onUploaded, onError, multiple = true, children, className = "btn-quiet" }: {
  onUploaded: (paths: string[]) => void; onError: (message: string) => void; multiple?: boolean; children: React.ReactNode; className?: string;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <label className={`${className} cursor-pointer focus-within:ring-2 ${busy ? "pointer-events-none opacity-50" : ""}`}>
      {busy ? "Uploading…" : children}
      <input type="file" accept="image/*" multiple={multiple} className="sr-only" onChange={async (e) => {
        const files = [...(e.target.files ?? [])].slice(0, 8);
        e.target.value = "";
        if (!files.length) return;
        setBusy(true);
        onError("");
        try {
          const { shrinkPhoto } = await import("./photo");
          const paths: string[] = [];
          for (const file of files) paths.push((await post<{ path: string }>("/api/media", { data: await shrinkPhoto(file) })).path);
          onUploaded(paths);
        } catch (error) { onError(error instanceof Error ? error.message : "That image could not be read."); }
        finally { setBusy(false); }
      }} />
    </label>
  );
}
