"use client";

import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import { drawPoster, HEADLINES, LAYOUTS, SIZES, type Headline, type Layout, type Size } from "../poster";
import { CopyButton, Header, post, type PanelProps } from "../shared";

export function Marketing({ data, busy, propose, go }: PanelProps) {
  const record = data.published?.record;
  const [productId, setProductId] = useState("");
  const [size, setSize] = useState<Size>("square");
  const [layout, setLayout] = useState<Layout>("magazine");
  const [headline, setHeadline] = useState<Headline>("new");
  const [error, setError] = useState("");
  const [hindi, setHindi] = useState(false);
  const [qr, setQr] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const product = record?.products.find((p) => p.id === productId) ?? record?.products[0];

  useEffect(() => {
    if (!record || !product) return;
    // Draw off-screen first so quick changes cannot interleave on the visible canvas.
    let stale = false;
    const scratch = document.createElement("canvas");
    drawPoster(scratch, record, product, size, layout, headline, data.storeUrl).then(() => {
      if (stale || !canvas.current) return;
      Object.assign(canvas.current, { width: scratch.width, height: scratch.height });
      canvas.current.getContext("2d")!.drawImage(scratch, 0, 0);
      setError("");
    }).catch(() => !stale && setError("Could not draw this poster."));
    return () => { stale = true; };
  }, [record, product, size, layout, headline, data.storeUrl]);
  useEffect(() => { if (record) void QRCode.toDataURL(data.storeUrl, { width: 600, margin: 2 }).then(setQr); }, [record, data.storeUrl]);

  if (!record || !product || !data.exports) return (
    <><Header title="Marketing">Share your shop, make posters and send ready messages.</Header>
      <div className="card max-w-2xl">
        <h2 className="font-semibold">Put your website live to start sharing</h2>
        <p className="mt-1 text-sm text-muted">Once it is live you get a link and QR code to share, posters for every product, ready WhatsApp messages in English and Hindi, and a printable price list.</p>
        <p className="mt-3 text-sm">{data.missing.length ? `Still needed: ${data.missing.join(", ")}.` : "Everything needed is here."}</p>
        {data.missing.length
          ? <button className="btn mt-3" onClick={() => go("build")}>Finish in chat</button>
          : <button className="btn mt-3" disabled={busy || Boolean(data.pending)} onClick={() => propose([{ type: "publish" }], true)}>Publish website</button>}
      </div></>
  );
  const message = hindi ? data.exports.hindi : data.exports.whatsapp;
  const select = "field w-auto";
  const whatsapp = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
  return (
    <>
      <Header title="Marketing">Share your shop, make posters and send ready messages.</Header>
      <div className="card flex flex-wrap items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr && <img src={qr} alt="QR code for your website" className="size-24 rounded-lg border border-neutral-200" />}
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">Share your shop</h2>
          <a href={`/s/${data.slug}`} target="_blank" className="break-all text-sm text-muted underline">{data.storeUrl}</a>
          <div className="mt-3 flex flex-wrap gap-2">
            <a className="btn" href={whatsapp(data.exports.social)} target="_blank" rel="noreferrer">Share on WhatsApp</a>
            <CopyButton text={data.storeUrl} label="Copy link" />
            {qr && <a className="btn-quiet" download="shop-qr.png" href={qr}>Download QR</a>}
            <button className="btn-quiet" onClick={() => { if (navigator.share) void navigator.share({ text: data.exports!.social }).catch(() => {}); else void navigator.clipboard.writeText(data.exports!.social); }}>More apps</button>
          </div>
        </div>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <div className="card">
          <h2 className="font-semibold">Poster</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            <select className={select} aria-label="Product" value={product.id} onChange={(e) => setProductId(e.target.value)}>{record.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            <select className={select} aria-label="Layout" value={layout} onChange={(e) => setLayout(e.target.value as Layout)}>{Object.entries(LAYOUTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            <select className={select} aria-label="Size" value={size} onChange={(e) => setSize(e.target.value as Size)}>{Object.keys(SIZES).map((k) => <option key={k} value={k}>{k === "square" ? "Square post" : k === "portrait" ? "Portrait post" : "Status / story"}</option>)}</select>
            <select className={select} aria-label="Headline" value={headline} onChange={(e) => setHeadline(e.target.value as Headline)}>{Object.entries(HEADLINES).map(([k, v]) => <option key={k} value={k}>{v || "No headline"}</option>)}</select>
          </div>
          {error && <p role="alert" className="mt-2 text-sm text-deep">{error}</p>}
          <canvas ref={canvas} role="img" aria-label={`Poster for ${product.name}, ₹${product.price}`} className="mx-auto mt-3 max-h-[560px] w-auto max-w-full rounded-xl shadow-lg" />
          <button className="btn mt-3 w-full" onClick={() => {
            Object.assign(document.createElement("a"), { href: canvas.current!.toDataURL("image/png"), download: `${product.name.replace(/\s+/g, "-").toLowerCase()}-${layout}-${size}.png` }).click();
          }}>Download poster</button>
        </div>
        <div className="space-y-4">
          <div className="card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">Ready message</h2>
              <div className="flex gap-1 rounded-lg bg-soft p-1 text-xs" role="group" aria-label="Message language">
                {([["English", false], ["हिंदी", true]] as const).map(([label, value]) => <button key={label} aria-pressed={hindi === value} className={`rounded-md px-3 py-1 font-medium ${hindi === value ? "bg-white shadow-sm" : "text-muted"}`} onClick={() => setHindi(value)}>{label}</button>)}
              </div>
            </div>
            <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-soft p-3 font-sans text-sm">{message}</pre>
            <div className="mt-2 flex flex-wrap gap-2">
              <a className="btn" href={whatsapp(message)} target="_blank" rel="noreferrer">Send on WhatsApp</a>
              <CopyButton text={message} />
            </div>
          </div>
          <Writer data={data} busy={busy} propose={propose} />
          <div className="card">
            <h2 className="font-semibold">Print for your counter</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              <a className="btn-quiet" href="/app/print?doc=pricelist" target="_blank">Price list (A4)</a>
              <a className="btn-quiet" href="/app/print?doc=card" target="_blank">QR stand card</a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

const KINDS = [["whatsapp", "WhatsApp broadcast"], ["caption", "Instagram caption"], ["festival", "Festival greeting"], ["tagline", "Tagline"], ["description", "Product description"]] as const;

function Writer({ data, busy, propose }: Pick<PanelProps, "data" | "busy" | "propose">) {
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>("whatsapp");
  const [productId, setProductId] = useState("");
  const [result, setResult] = useState<{ options: string[]; blocked: number } | null>(null);
  const [status, setStatus] = useState("");
  const product = data.passport.products.find((p) => p.id === productId) ?? data.passport.products[0];

  async function draft() {
    setStatus("Writing…");
    setResult(null);
    try { setResult(await post("/api/draft", { kind, productId: kind === "description" ? product?.id : undefined })); setStatus(""); }
    catch (e) { setStatus(e instanceof Error ? e.message : "Could not write."); }
  }

  return (
    <div className="card">
      <h2 className="font-semibold">AI writer</h2>
      {!data.model ? <p className="mt-1 text-sm text-muted">Needs an AI model. The ready-made messages below work without one.</p> : (
        <>
          <p className="text-xs text-muted">Check every word before you post it.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <select className="field w-auto" aria-label="What to write" value={kind} onChange={(e) => { setKind(e.target.value as typeof kind); setResult(null); }}>{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            {kind === "description" && <select className="field w-auto" aria-label="Product to describe" value={product?.id ?? ""} onChange={(e) => { setProductId(e.target.value); setResult(null); }}>{data.passport.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}
            <button className="btn" onClick={draft} disabled={busy || status === "Writing…" || (kind === "description" && !product)}>Write 3 options</button>
          </div>
        </>
      )}
      {status && <p role="status" className="mt-2 text-sm">{status}</p>}
      {result && result.blocked > 0 && <p className="mt-2 text-xs text-muted">{result.blocked} option{result.blocked === 1 ? "" : "s"} removed for claims or prices we cannot back up.</p>}
      <ul className="mt-2 space-y-2">
        {result?.options.map((text) => (
          <li key={text} className="whitespace-pre-wrap rounded-xl bg-soft p-2 text-sm">{text}
            <div className="mt-1 flex flex-wrap gap-2">
              <CopyButton text={text} />
              {(kind === "whatsapp" || kind === "festival") && <a className="btn-quiet text-xs" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${data.storeUrl}`)}`}>Send on WhatsApp</a>}
              {(kind === "tagline" || kind === "description") && <button className="btn-quiet text-xs" disabled={busy} onClick={() => propose([kind === "tagline" ? { type: "set_business", fields: { tagline: text } } : { type: "set_description", productId: product!.id, description: text }], true)}>Use on website</button>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
