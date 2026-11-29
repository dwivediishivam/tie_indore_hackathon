"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { BannerStudio } from "./BannerStudio";
import { drawPoster, HEADLINES, SIZES, type Headline } from "./poster";
import { CopyButton, type PanelProps } from "./shared";

export function CreatePanel({ data, busy, propose }: PanelProps) {
  const record = data.published?.record;
  const [productId, setProductId] = useState("");
  const [size, setSize] = useState<keyof typeof SIZES>("square");
  const [headline, setHeadline] = useState<Headline>("fresh");
  const [qr, setQr] = useState("");
  const [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const product = record?.products.find((p) => p.id === productId) ?? record?.products[0];

  useEffect(() => {
    if (!record || !product || !canvas.current) return;
    // Draw off-screen first so quick changes cannot interleave on the visible canvas.
    let stale = false;
    const scratch = document.createElement("canvas");
    drawPoster(scratch, record, product, size, headline, data.storeUrl).then(() => {
      if (stale || !canvas.current) return;
      Object.assign(canvas.current, { width: scratch.width, height: scratch.height });
      canvas.current.getContext("2d")!.drawImage(scratch, 0, 0);
      setError("");
    }).catch(() => !stale && setError("Could not draw this poster."));
    return () => { stale = true; };
  }, [record, product, size, headline, data.storeUrl]);
  useEffect(() => { if (record) void QRCode.toDataURL(data.storeUrl, { width: 600, margin: 2 }).then(setQr); }, [record, data.storeUrl]);

  return (
    <div className="space-y-4">
      {record && product ? (
        <>
          <div>
            <h2 className="font-semibold">Posters</h2>
            <p className="text-xs text-muted">Made from your approved record, so prices always match your store. Your photo is only framed, never regenerated.</p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <select className="field" aria-label="Product" value={product.id} onChange={(e) => setProductId(e.target.value)}>{record.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            <select className="field" aria-label="Size" value={size} onChange={(e) => setSize(e.target.value as keyof typeof SIZES)}><option value="square">Post (square)</option><option value="story">Status / story</option></select>
            <select className="field" aria-label="Headline" value={headline} onChange={(e) => setHeadline(e.target.value as Headline)}>{Object.entries(HEADLINES).map(([k, v]) => <option key={k} value={k}>{v || "No headline"}</option>)}</select>
          </div>
          {error && <p role="alert" className="text-sm text-deep">{error}</p>}
          <canvas ref={canvas} role="img" aria-label={`Poster for ${product.name}, ₹${product.price}`} className="mx-auto max-h-[460px] w-auto max-w-full rounded-xl border" />
          <button className="btn w-full" onClick={() => {
            const link = Object.assign(document.createElement("a"), { href: canvas.current!.toDataURL("image/png"), download: `${product.name.replace(/\s+/g, "-").toLowerCase()}-${size}.png` });
            link.click();
          }}>Download poster</button>
          {qr && (
            <div className="flex items-center gap-4 rounded-xl border p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt="QR code for your store" className="size-24" />
              <div className="text-sm"><b>Store QR code</b><p className="text-muted">For your counter, packs and bills.</p><a className="btn-quiet mt-2 text-xs" href={qr} download="store-qr.png">Download QR</a></div>
            </div>
          )}
        </>
      ) : <p className="text-sm text-muted">Publish your store to make posters and a store QR code.</p>}
      <BannerStudio data={data} busy={busy} propose={propose} />
      <AiDrafts data={data} busy={busy} propose={propose} />
    </div>
  );
}

function AiDrafts({ data, busy, propose }: Pick<PanelProps, "data" | "busy" | "propose">) {
  const [kind, setKind] = useState<"tagline" | "description" | "caption">("tagline");
  const [productId, setProductId] = useState("");
  const [result, setResult] = useState<{ options: string[]; blocked: number } | null>(null);
  const [status, setStatus] = useState("");
  const product = data.passport.products.find((p) => p.id === productId) ?? data.passport.products[0];

  async function draft() {
    setStatus("Writing…");
    setResult(null);
    try {
      const res = await fetch("/api/draft", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, productId: kind === "description" ? product?.id : undefined }) });
      const json = await res.json();
      if (!res.ok) return setStatus(json.error);
      setResult(json);
      setStatus("");
    } catch { setStatus("Could not reach the server."); }
  }

  return (
    <div className="rounded-xl border p-3">
      <h2 className="text-sm font-semibold">AI wording help</h2>
      {!data.model ? <p className="mt-1 text-sm text-muted">No AI model is connected. Chat commands, posters and exports work without one.</p> : (
        <>
          <p className="mt-1 text-xs text-muted">Drafted by {data.model}. Unproven claims and unlisted prices are filtered out. Check every word before using it.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <select className="field w-auto" aria-label="What to write" value={kind} onChange={(e) => { setKind(e.target.value as typeof kind); setResult(null); }}><option value="tagline">Tagline</option><option value="description">Product description</option><option value="caption">Social caption</option></select>
            {kind === "description" && <select className="field w-auto" aria-label="Product to describe" value={product?.id ?? ""} onChange={(e) => { setProductId(e.target.value); setResult(null); }}>{data.passport.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}
            <button className="btn" onClick={draft} disabled={busy || status === "Writing…" || (kind === "description" && !product)}>Draft</button>
          </div>
        </>
      )}
      {status && <p role="status" className="mt-2 text-sm">{status}</p>}
      {result && <p className="mt-2 text-xs text-muted">{result.blocked ? `${result.blocked} draft(s) blocked by the claim filter.` : ""}</p>}
      <ul className="mt-2 space-y-2">
        {result?.options.map((text) => (
          <li key={text} className="rounded-lg bg-soft p-2 text-sm">{text}
            <div className="mt-1 flex gap-2">
              <CopyButton text={text} />
              {kind !== "caption" && <button className="btn-quiet text-xs" disabled={busy} onClick={() => propose([kind === "tagline" ? { type: "set_business", fields: { tagline: text } } : { type: "set_description", productId: product!.id, description: text }])}>Preview in my record</button>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
