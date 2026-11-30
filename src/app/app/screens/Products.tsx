"use client";

import { Compare } from "@/components/Compare";
import { useState } from "react";
import { PhotoStudio, UploadButton } from "../PhotoStudio";
import { Header, type PanelProps } from "../shared";

export function Products(props: PanelProps) {
  const { data, busy, propose, go } = props;
  const [studio, setStudio] = useState<{ raw: string; productId?: string }[]>([]);
  const [error, setError] = useState("");
  const products = data.draft.products;
  const withPhotos = products.filter((p) => p.photo).length;

  return (
    <>
      <Header title="Products and photo studio">Upload ordinary phone photos. AI restyles the background and light into a studio shot, and buyers can always see your original.</Header>
      <div className="card flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1"><p className="font-semibold">Drop in raw photos</p><p className="text-sm text-muted">{products.length} products · {withPhotos} with photos. About 10 seconds for each studio shot.</p></div>
        <UploadButton className="btn" onUploaded={(paths) => setStudio((s) => [...s, ...paths.map((raw) => ({ raw }))])} onError={setError}>Upload photos</UploadButton>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-deep">{error}</p>}
      {studio.length > 0 && <div className="mt-3 grid gap-3 lg:grid-cols-2">{studio.map((item) => <PhotoStudio key={item.raw + item.productId} data={data} busy={busy} propose={propose} {...item} onDone={() => setStudio((s) => s.filter((x) => x !== item))} />)}</div>}

      <form className="card mt-4 grid gap-2 sm:grid-cols-[2fr_1fr_1fr_1fr_auto]" onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
        if (await propose([{ type: "add_product", name: f.name, price: Number(f.price), unit: f.unit || "piece", ...(f.category ? { category: f.category } : {}) }], true)) form.reset();
      }}>
        <input name="name" required maxLength={60} className="field" placeholder="Product name" aria-label="Product name" />
        <input name="price" required type="number" min="1" step="0.01" className="field" placeholder="Price ₹" aria-label="Price in rupees" />
        <input name="unit" maxLength={30} className="field" placeholder="Pack, e.g. piece" aria-label="Pack or size" />
        <input name="category" maxLength={40} className="field" placeholder="Collection" aria-label="Collection" />
        <button className="btn" disabled={busy}>Add product</button>
      </form>

      <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {products.map((p) => (
          <li key={p.id} className="card flex flex-col gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.aiPhoto && p.original && p.photo ? <Compare real={p.original} ai={p.photo} name={p.name} className="rounded-xl" /> : p.photo ? <img src={p.photo} alt={p.name} className="aspect-square w-full rounded-xl object-cover" /> : <div className="grid aspect-square place-items-center rounded-xl bg-soft text-sm text-muted">No photo yet</div>}
            <div><p className="font-semibold">{p.name}</p><p className="text-xs text-muted">{p.category ?? "No collection"} · per {p.unit}{p.aiPhoto ? " · AI-styled photo" : ""}</p></div>
            {p.description && <p className="line-clamp-2 text-xs text-muted">{p.description}</p>}
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void propose([{ type: "set_price", productId: p.id, price: Number(new FormData(e.currentTarget).get("price")) }], true); }}>
              <label className="flex flex-1 items-center gap-1 text-sm">₹<input key={p.price} name="price" type="number" min="1" step="0.01" defaultValue={p.price} className="field" aria-label={`Price of ${p.name}`} /></label>
              <button className="btn-quiet text-xs" disabled={busy}>Set price</button>
            </form>
            <div className="mt-auto flex flex-wrap gap-2">
              <UploadButton multiple={false} className="btn-quiet text-xs" onUploaded={([raw]) => { setStudio((s) => [...s, { raw, productId: p.id }]); scrollTo({ top: 0 }); document.getElementById("screen")?.scrollTo({ top: 0, behavior: "smooth" }); }} onError={setError}>{p.photo ? "New photo" : "Add photo"}</UploadButton>
              {(p.original ?? p.photo) && data.imageModel && <button className="btn-quiet text-xs" onClick={() => { setStudio((s) => [...s, { raw: (p.original ?? p.photo)!, productId: p.id }]); document.getElementById("screen")?.scrollTo({ top: 0, behavior: "smooth" }); }}>Restyle</button>}
              <button className="btn-quiet text-xs" disabled={busy} onClick={() => propose([{ type: "set_stock", productId: p.id, inStock: !p.inStock }], true)}>{p.inStock ? "Mark sold out" : "Back in stock"}</button>
              <button className="btn-quiet text-xs text-deep" disabled={busy} onClick={() => propose([{ type: "remove_product", productId: p.id }], true)}>Remove</button>
            </div>
          </li>
        ))}
      </ul>
      {!products.length && <p className="mt-6 text-sm text-muted">No products yet. Add one above, or <button className="font-semibold underline" onClick={() => go("build")}>tell Setu in chat</button>.</p>}
    </>
  );
}
