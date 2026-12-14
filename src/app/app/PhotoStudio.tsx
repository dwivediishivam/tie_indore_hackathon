"use client";

import { Check, RefreshCw, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { Compare } from "@/components/Compare";
import { Alert, Button, buttonClass, cn, Field, Select, Spinner } from "@/components/ui";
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
    <section aria-label="Photo studio" className="relative rounded-xl border border-line bg-surface p-4 shadow-xs">
      <Button variant="ghost" size="sm" icon className="absolute right-2 top-2" aria-label="Close" onClick={onDone}><X /></Button>
      <h3 className="pr-10 text-sm font-semibold">{data.imageModel ? "Make a studio photo" : "Use this photo"}</h3>
      <div className="mt-3">
        {result ? (
          <figure>
            <Compare real={raw} ai={result} name="your product" className="rounded-lg" />
            <figcaption className="mt-1.5 text-center text-xs text-muted">Drag to compare. Check the pattern and colours match.</figcaption>
          </figure>
        ) : (
          <div className={cn("grid gap-3", data.imageModel ? "grid-cols-2" : "grid-cols-1 sm:w-1/2")}>
            <figure><img src={raw} alt="Your original photo" className="aspect-square w-full rounded-lg bg-subtle object-cover" /><figcaption className="mt-1.5 text-center text-xs text-muted">Your photo</figcaption></figure>
            {data.imageModel && (
              <figure>
                <div className="grid aspect-square place-items-center rounded-lg border border-dashed border-line-strong bg-canvas p-3 text-center text-xs text-muted">
                  {working ? <span className="flex flex-col items-center gap-2"><Spinner className="size-5" />Setting up the studio…</span> : <span className="flex flex-col items-center gap-2"><Sparkles className="size-5" />Studio photo appears here</span>}
                </div>
                <figcaption className="mt-1.5 text-center text-xs text-muted">AI-styled</figcaption>
              </figure>
            )}
          </div>
        )}
      </div>
      {products.length === 0 ? <p className="mt-4 text-sm text-muted">Add a product first. In the chat, say for example: “Add cotton dupatta 850 rupees per piece”.</p> : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Which product is this?"><Select aria-label="Which product is this?" value={target} onChange={(e) => setTarget(e.target.value)}>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
          {data.imageModel && <Field label="Studio scene"><Select aria-label="Studio scene" value={scene} onChange={(e) => setScene(e.target.value)}>{SCENE_OPTIONS.map(([v, label]) => <option key={v} value={v}>{label}</option>)}</Select></Field>}
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {data.imageModel && <Button variant={result ? "secondary" : "primary"} disabled={working || busy} onClick={enhance}>{working ? <Spinner /> : result ? <RefreshCw /> : <Sparkles />}{result ? "Try again" : "Make studio photo"}</Button>}
        {result && <Button variant="primary" disabled={busy || !target} onClick={() => use(true)}><Check />Use studio photo</Button>}
        <Button disabled={busy || !target || working} onClick={() => use(false)}>Use my original</Button>
      </div>
      {status && (working ? <p role="status" className="mt-3 text-sm text-muted">{status}</p> : <Alert className="mt-3">{status}</Alert>)}
    </section>
  );
}

/** Picks files, uploads them untouched apart from resizing, and hands back their addresses. */
export function UploadButton({ onUploaded, onError, multiple = true, iconOnly = false, children, className = buttonClass() }: {
  onUploaded: (paths: string[]) => void; onError: (message: string) => void; multiple?: boolean; iconOnly?: boolean; children: React.ReactNode; className?: string;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <label className={cn(className, "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand", busy && "pointer-events-none opacity-50")}>
      {busy ? <><Spinner />{iconOnly ? <span className="sr-only">Uploading…</span> : "Uploading…"}</> : children}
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
