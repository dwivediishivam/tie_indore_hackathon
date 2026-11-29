"use client";

import { useState } from "react";
import { DetailsForm } from "./DetailsForm";
import { framePhoto } from "./photo";
import type { PanelProps } from "./shared";

export function PassportPanel({ data, busy, propose }: PanelProps) {
  const [error, setError] = useState("");
  const { passport, published } = data;
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">{passport.business.name ?? "Unnamed business"}</h2>
          <p className="text-sm text-muted">{[passport.business.city, passport.business.state].filter(Boolean).join(", ") || "Location not set"} · record version {data.version} · self-declared</p>
        </div>
        {published
          ? <a className="btn-quiet shrink-0" href={`/s/${data.slug}`} target="_blank">View store</a>
          : <button className="btn shrink-0" disabled={busy || data.missing.length > 0} onClick={() => propose([{ type: "publish" }])}>Publish</button>}
      </div>
      {data.missing.length > 0 && <p className="rounded-xl bg-amber-50 p-3 text-sm">Needed before publishing: {data.missing.join(", ")}.</p>}
      {error && <p role="alert" className="text-sm text-deep">{error}</p>}
      <ul className="divide-y divide-neutral-200">
        {passport.products.map((p) => (
          <li key={p.id} className="flex items-center gap-3 py-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.photo ? <img src={p.photo} alt={p.name} className="size-14 rounded-lg border object-cover" /> : <div className="size-14 shrink-0 rounded-lg bg-soft" />}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{p.name}</p>
              <p className="text-sm text-muted">₹{p.price} / {p.unit}{p.inStock ? "" : " · out of stock"}</p>
              {p.description && <p className="text-xs text-muted">{p.description}</p>}
            </div>
            <label className="btn-quiet cursor-pointer text-xs focus-within:ring-2">
              {p.photo ? "Change photo" : "Add photo"}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                setError("");
                try { await propose([{ type: "set_photo", productId: p.id, photo: await framePhoto(file) }]); }
                catch { setError("That image could not be read."); }
              }} />
            </label>
          </li>
        ))}
      </ul>
      <DetailsForm key={data.version} business={passport.business} busy={busy} onPropose={(fields) => propose([{ type: "set_business", fields }])} />
    </div>
  );
}
