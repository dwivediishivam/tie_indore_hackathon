"use client";

import { Camera, ImagePlus, MessageCircle, Package, Plus, Sparkles, Trash } from "lucide-react";
import { useState } from "react";
import { Compare } from "@/components/Compare";
import { Alert, Badge, Button, buttonClass, Card, CardHeader, cn, EmptyState, Field, Input, PageHeader, Switch } from "@/components/ui";
import { PhotoStudio, UploadButton } from "../PhotoStudio";
import type { PanelProps } from "../shared";

export function Products(props: PanelProps) {
  const { data, busy, propose, go } = props;
  const [studio, setStudio] = useState<{ raw: string; productId?: string }[]>([]);
  const [error, setError] = useState("");
  const products = data.draft.products;
  const withPhotos = products.filter((p) => p.photo).length;
  const toTop = () => document.getElementById("screen")?.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <>
      <PageHeader title="Products"
        description={<>{data.imageModel ? "Upload phone photos and turn them into studio shots. Buyers can always see your original." : "Your products and their photos."} <span className="whitespace-nowrap">{products.length} product{products.length === 1 ? "" : "s"}, {withPhotos} with photos.</span></>}
        actions={<UploadButton className={buttonClass({ variant: "primary" })} onUploaded={(paths) => setStudio((s) => [...s, ...paths.map((raw) => ({ raw }))])} onError={setError}><ImagePlus />Upload photos</UploadButton>} />
      {error && <Alert className="mb-4">{error}</Alert>}
      {studio.length > 0 && <div className="mb-6 grid gap-4 lg:grid-cols-2">{studio.map((item) => <PhotoStudio key={item.raw + item.productId} data={data} busy={busy} propose={propose} {...item} onDone={() => setStudio((s) => s.filter((x) => x !== item))} />)}</div>}

      <Card>
        <CardHeader title="Add a product" />
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto] lg:items-end" onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
          if (await propose([{ type: "add_product", name: f.name, price: Number(f.price), unit: f.unit || "piece", ...(f.category ? { category: f.category } : {}) }], true)) form.reset();
        }}>
          <Field label="Product name"><Input name="name" required maxLength={60} placeholder="Cotton stole" /></Field>
          <Field label="Price in rupees"><Input name="price" required type="number" min="1" step="0.01" placeholder="650" /></Field>
          <Field label="Pack or size"><Input name="unit" maxLength={30} placeholder="piece" /></Field>
          <Field label="Collection"><Input name="category" maxLength={40} placeholder="Optional" /></Field>
          <Button variant="primary" disabled={busy}><Plus />Add product</Button>
        </form>
      </Card>

      {products.length ? (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((p) => (
            <li key={p.id} className="flex flex-col gap-3 overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
              <div className="relative">
                <div className={cn(!p.inStock && "opacity-50 grayscale")}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.aiPhoto && p.original && p.photo ? <Compare real={p.original} ai={p.photo} name={p.name} /> : p.photo ? <img src={p.photo} alt={p.name} className="aspect-square w-full object-cover" /> : (
                    <div className="grid aspect-square place-items-center bg-subtle text-sm text-muted"><span className="flex flex-col items-center gap-2"><Camera className="size-6" />No photo yet</span></div>
                  )}
                </div>
                {!p.inStock && <Badge tone="warning" className="absolute left-3 top-3">Sold out</Badge>}
              </div>
              <div className="flex flex-1 flex-col gap-3 px-4 pb-4">
                <div className={cn(!p.inStock && "opacity-60")}>
                  <h2 className="font-semibold leading-6">{p.name}</h2>
                  <p className="text-xs text-muted">{p.category ?? "No collection"} · per {p.unit}{p.aiPhoto ? " · AI-styled photo" : ""}</p>
                  {p.description && <p className="mt-1.5 line-clamp-2 text-sm text-muted">{p.description}</p>}
                </div>
                <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void propose([{ type: "set_price", productId: p.id, price: Number(new FormData(e.currentTarget).get("price")) }], true); }}>
                  <span className="relative flex-1">
                    <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">₹</span>
                    <Input key={p.price} name="price" type="number" min="1" step="0.01" defaultValue={p.price} className="pl-7" aria-label={`Price of ${p.name}`} />
                  </span>
                  <Button disabled={busy}>Set price</Button>
                </form>
                {!p.inStock && <Switch checked={!p.hideWhenSoldOut} disabled={busy} label="Show on website while sold out"
                  onChange={(show) => propose([{ type: "set_hidden", productId: p.id, hidden: !show }], true)} />}
                <div className="mt-auto flex flex-wrap gap-2 border-t border-line pt-3">
                  <UploadButton multiple={false} className={buttonClass({ size: "sm" })} onUploaded={([raw]) => { setStudio((s) => [...s, { raw, productId: p.id }]); scrollTo({ top: 0 }); toTop(); }} onError={setError}><Camera />{p.photo ? "New photo" : "Add photo"}</UploadButton>
                  {(p.original ?? p.photo) && data.imageModel && <Button size="sm" onClick={() => { setStudio((s) => [...s, { raw: (p.original ?? p.photo)!, productId: p.id }]); toTop(); }}><Sparkles />Restyle</Button>}
                  <Button size="sm" disabled={busy} onClick={() => propose([{ type: "set_stock", productId: p.id, inStock: !p.inStock }], true)}>{p.inStock ? "Mark sold out" : "Back in stock"}</Button>
                  <Button size="sm" variant="danger" disabled={busy} onClick={() => propose([{ type: "remove_product", productId: p.id }], true)}><Trash />Remove</Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState className="mt-6" icon={Package} title="No products yet" action={<Button onClick={() => go("build")}><MessageCircle />Tell Setu in chat</Button>}>Add one above, or describe what you sell in the chat.</EmptyState>
      )}
    </>
  );
}
