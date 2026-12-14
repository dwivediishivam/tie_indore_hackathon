"use client";

import QRCode from "qrcode";
import { Download, Globe, Megaphone, MessageCircle, Printer, Share2, WandSparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Alert, Button, buttonClass, Card, CardHeader, EmptyState, Field, PageHeader, Segmented, Select, Spinner } from "@/components/ui";
import { drawPoster, HEADLINES, LAYOUTS, SIZES, type Headline, type Layout, type Size } from "../poster";
import { CopyButton, post, WAITING, type PanelProps } from "../shared";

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

  const header = <PageHeader title="Marketing" description="Share your shop, make posters and send ready messages." />;
  if (!record || !product || !data.exports) return (
    <>{header}
      <EmptyState icon={Megaphone} title="Put your website live to start sharing" className="max-w-2xl"
        action={data.missing.length
          ? <Button variant="primary" onClick={() => go("build")}><MessageCircle />Finish in chat</Button>
          : <Button variant="primary" disabled={busy || Boolean(data.pending)} onClick={() => propose([{ type: "publish" }], true)}><Globe />Publish website</Button>}>
        Once it is live you get a link and QR code to share, posters for every product, ready WhatsApp messages in English and Hindi, and a printable price list.
        <span className="mt-2 block font-medium text-ink">{data.missing.length ? `Still needed: ${data.missing.join(", ")}.` : data.pending ? WAITING : "Everything needed is here."}</span>
      </EmptyState>
    </>
  );
  const message = hindi ? data.exports.hindi : data.exports.whatsapp;
  const whatsapp = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
  return (
    <>
      {header}
      <Card className="flex flex-wrap items-center gap-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr && <img src={qr} alt="QR code for your website" className="size-24 rounded-lg border border-line" />}
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">Share your shop</h2>
          <a href={`/s/${data.slug}`} target="_blank" className="break-all text-sm text-muted underline underline-offset-2 hover:text-ink">{data.storeUrl}</a>
          <div className="mt-3 flex flex-wrap gap-2">
            <a className={buttonClass({ variant: "primary" })} href={whatsapp(data.exports.social)} target="_blank" rel="noreferrer"><MessageCircle />Share on WhatsApp</a>
            <CopyButton text={data.storeUrl} label="Copy link" />
            {qr && <a className={buttonClass()} download="shop-qr.png" href={qr}><Download />Download QR</a>}
            <Button onClick={() => { if (navigator.share) void navigator.share({ text: data.exports!.social }).catch(() => {}); else void navigator.clipboard.writeText(data.exports!.social); }}><Share2 />More apps</Button>
          </div>
        </div>
      </Card>
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Poster" description="Prices come from your published website." />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Product"><Select value={product.id} onChange={(e) => setProductId(e.target.value)}>{record.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
            <Field label="Layout"><Select value={layout} onChange={(e) => setLayout(e.target.value as Layout)}>{Object.entries(LAYOUTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
            <Field label="Size"><Select value={size} onChange={(e) => setSize(e.target.value as Size)}>{Object.keys(SIZES).map((k) => <option key={k} value={k}>{k === "square" ? "Square post" : k === "portrait" ? "Portrait post" : "Status / story"}</option>)}</Select></Field>
            <Field label="Headline"><Select value={headline} onChange={(e) => setHeadline(e.target.value as Headline)}>{Object.entries(HEADLINES).map(([k, v]) => <option key={k} value={k}>{v || "No headline"}</option>)}</Select></Field>
          </div>
          {error && <Alert className="mt-3">{error}</Alert>}
          <div className="mt-4 rounded-lg bg-canvas p-4">
            <canvas ref={canvas} role="img" aria-label={`Poster for ${product.name}, ₹${product.price}`} className="mx-auto max-h-[520px] w-auto max-w-full rounded-lg shadow-lg" />
          </div>
          <Button variant="primary" className="mt-4 w-full" onClick={() => {
            Object.assign(document.createElement("a"), { href: canvas.current!.toDataURL("image/png"), download: `${product.name.replace(/\s+/g, "-").toLowerCase()}-${layout}-${size}.png` }).click();
          }}><Download />Download poster</Button>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader title="Ready message" action={<Segmented size="sm" label="Message language" value={hindi ? "hi" : "en"} onChange={(v) => setHindi(v === "hi")} options={[["en", "English"], ["hi", "हिंदी"]]} />} />
            <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-canvas p-3 font-sans text-sm leading-relaxed">{message}</pre>
            <div className="mt-3 flex flex-wrap gap-2">
              <a className={buttonClass({ variant: "primary" })} href={whatsapp(message)} target="_blank" rel="noreferrer"><MessageCircle />Send on WhatsApp</a>
              <CopyButton text={message} />
            </div>
          </Card>
          <Writer data={data} busy={busy} propose={propose} />
          <Card>
            <CardHeader title="Print for your counter" description="Opens a page you can print or save as PDF." />
            <div className="flex flex-wrap gap-2">
              <a className={buttonClass()} href="/app/print?doc=pricelist" target="_blank"><Printer />Price list (A4)</a>
              <a className={buttonClass()} href="/app/print?doc=card" target="_blank"><Printer />QR stand card</a>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

const KINDS = [["whatsapp", "WhatsApp broadcast"], ["caption", "Instagram caption"], ["festival", "Festival greeting"], ["tagline", "Tagline"], ["description", "Product description"]] as const;

function Writer({ data, busy, propose }: Pick<PanelProps, "data" | "busy" | "propose">) {
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>("whatsapp");
  const [language, setLanguage] = useState<"english" | "hindi" | "hinglish">("hinglish");
  const [productId, setProductId] = useState("");
  const [result, setResult] = useState<{ options: string[]; blocked: number } | null>(null);
  const [status, setStatus] = useState("");
  const product = data.passport.products.find((p) => p.id === productId) ?? data.passport.products[0];
  const writing = status === "Writing…";

  async function draft() {
    setStatus("Writing…");
    setResult(null);
    try { setResult(await post("/api/draft", { kind, language, productId: kind === "description" ? product?.id : undefined })); setStatus(""); }
    catch (e) { setStatus(e instanceof Error ? e.message : "Could not write."); }
  }

  return (
    <Card>
      <CardHeader title="AI writer" description={data.model ? "Check every word before you post it." : "Needs an AI model. The ready-made messages above work without one."} />
      {data.model && (
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid w-full gap-1.5">
            <span className="text-sm font-medium text-ink">Language</span>
            <Segmented label="Language" value={language} onChange={(v) => { setLanguage(v); setResult(null); }} options={[["english", "English"], ["hindi", "हिंदी"], ["hinglish", "Hinglish"]]} />
          </div>
          <Field label="What to write" className="min-w-44 flex-1"><Select value={kind} onChange={(e) => { setKind(e.target.value as typeof kind); setResult(null); }}>{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
          {kind === "description" && <Field label="Product to describe" className="min-w-44 flex-1"><Select value={product?.id ?? ""} onChange={(e) => { setProductId(e.target.value); setResult(null); }}>{data.passport.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>}
          <Button variant="primary" onClick={draft} disabled={busy || writing || (kind === "description" && !product)}>{writing ? <Spinner /> : <WandSparkles />}Write 3 options</Button>
        </div>
      )}
      {status && (writing ? <p role="status" className="mt-3 text-sm text-muted">{status}</p> : <Alert className="mt-3">{status}</Alert>)}
      {result && result.blocked > 0 && <p className="mt-3 text-xs text-muted">{result.blocked} option{result.blocked === 1 ? "" : "s"} removed for claims or prices we cannot back up.</p>}
      {result && (
        <ul className="mt-4 space-y-3">
          {result.options.map((text) => (
            <li key={text} className="rounded-lg border border-line p-3 text-sm">
              <p className="whitespace-pre-wrap leading-relaxed">{text}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <CopyButton text={text} size="sm" />
                {(kind === "whatsapp" || kind === "festival") && <a className={buttonClass({ size: "sm" })} target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${data.storeUrl}`)}`}><MessageCircle />Send on WhatsApp</a>}
                {(kind === "tagline" || kind === "description") && <Button size="sm" disabled={busy} onClick={() => propose([kind === "tagline" ? { type: "set_business", fields: { tagline: text } } : { type: "set_description", productId: product!.id, description: text }], true)}>Use on website</Button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
