"use client";

import { useState } from "react";
import { fitBanner } from "./photo";
import type { PanelProps } from "./shared";

const STYLES = [["festive", "Marigold festive"], ["rangoli", "Rangoli"], ["spices", "Spice pattern"], ["monsoon", "Monsoon green"]] as const;

export function BannerStudio({ data, busy, propose }: Pick<PanelProps, "data" | "busy" | "propose">) {
  const [style, setStyle] = useState<string>("festive");
  const [preview, setPreview] = useState("");
  const [status, setStatus] = useState("");
  const working = status === "Painting… this takes a few seconds.";

  async function generate() {
    setStatus("Painting… this takes a few seconds.");
    setPreview("");
    try {
      const res = await fetch("/api/image", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ style }) });
      const json = await res.json();
      if (!res.ok) return setStatus(json.error);
      setPreview(await fitBanner(json.image));
      setStatus("");
    } catch { setStatus("Could not make the image."); }
  }

  return (
    <div className="rounded-xl border p-3">
      <h2 className="text-sm font-semibold">AI store banner</h2>
      <p className="mt-1 text-xs text-muted">A decorative background for your store and posters. It never draws your products, people or text.</p>
      {!data.imageModel ? <p className="mt-1 text-sm text-muted">AI images are not connected here.</p> : (
        <div className="mt-2 flex flex-wrap gap-2">
          <select className="field w-auto" aria-label="Banner style" value={style} onChange={(e) => setStyle(e.target.value)}>{STYLES.map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select>
          <button className="btn" disabled={busy || working} onClick={generate}>Create banner</button>
        </div>
      )}
      {status && <p role="status" className="mt-2 text-sm">{status}</p>}
      {(preview || data.passport.banner) && (
        <figure className="mt-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview || data.passport.banner} alt={preview ? "New banner preview" : "Current store banner"} className="w-full rounded-lg border" />
          <figcaption className="mt-1 text-xs text-muted">{preview ? "AI preview, not saved yet." : "Current banner."}</figcaption>
        </figure>
      )}
      <div className="mt-2 flex gap-2">
        {preview && <button className="btn text-xs" disabled={busy} onClick={async () => { if (await propose([{ type: "set_banner", banner: preview }])) setPreview(""); }}>Use this banner</button>}
        {!preview && data.passport.banner && <button className="btn-quiet text-xs" disabled={busy} onClick={() => propose([{ type: "set_banner", banner: null }])}>Remove banner</button>}
      </div>
    </div>
  );
}
