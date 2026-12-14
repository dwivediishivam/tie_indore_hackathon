"use client";

import { Check, Download, ExternalLink, Globe, ImagePlus, MessageCircle, Plus, Sparkles, Trash, Upload, WandSparkles } from "lucide-react";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Alert, Badge, Button, buttonClass, Card, CardHeader, Chip, cn, Field, Input, PageHeader, Select, Spinner, Textarea } from "@/components/ui";
import { TEMPLATES, THEMES_LIST, type Business, type Faq } from "@/lib/schema";
import { FONT_PAIRS, palette, THEMES } from "@/lib/themes";
import { UploadButton } from "../PhotoStudio";
import { CopyButton, post, type PanelProps } from "../shared";

const DESIGNS: Record<(typeof TEMPLATES)[number], [string, string]> = {
  heritage: ["Heritage", "Arched picture, serif type. Made for craft and handloom."],
  bazaar: ["Bazaar", "Full-width cover and big type. Bold and festive."],
  gallery: ["Gallery", "White and quiet, photos first. Boutique feel."],
};
const BANNERS = [["workshop", "Craft workshop"], ["drying", "Fabric in the sun"], ["festive", "Marigold festive"], ["spices", "Spice colours"], ["monsoon", "Monsoon green"]] as const;
const COPY = [["headline", "Website headline", 90], ["tagline", "Tagline", 90], ["announcement", "Announcement bar", 140], ["description", "Short description", 300], ["story", "Our story", 900]] as const;
const DETAILS = [["name", "Business name"], ["city", "Town or city"], ["state", "State"], ["whatsapp", "WhatsApp number (public)"], ["address", "Shop address (public)"], ["hours", "Opening hours"], ["deliveryArea", "Delivery area"], ["fssaiNumber", "FSSAI number, if you have one"], ["gstin", "GSTIN, if you have one"]] as const;

const changed = (form: HTMLFormElement, business: Business) => Object.fromEntries([...new FormData(form)]
  .map(([k, v]) => [k, String(v).trim()] as const).filter(([k, v]) => v && v !== (business as Record<string, unknown>)[k]));

export function Website({ data, busy, call, propose, say, go }: PanelProps) {
  const b = data.draft.business;
  const colours = palette(b);
  const [qr, setQr] = useState("");
  const [style, setStyle] = useState("workshop");
  const [status, setStatus] = useState("");
  const [faq, setFaq] = useState<Faq>(data.draft.faq ?? []);
  const [note, setNote] = useState("");
  const painting = status.startsWith("Painting");
  const live = Boolean(data.published);
  const fields = (value: Business) => propose([{ type: "set_business", fields: value }], true);
  const template = b.template ?? "heritage";

  useEffect(() => { if (live) void QRCode.toDataURL(data.storeUrl, { width: 700, margin: 2 }).then(setQr); }, [live, data.storeUrl]);
  useEffect(() => { setFaq(data.draft.faq ?? []); }, [data.version, data.pending?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function paint() {
    setStatus("Painting your cover… about 10 seconds.");
    try {
      const { path } = await post<{ path: string }>("/api/image", { style });
      await propose([{ type: "set_banner", banner: path, ai: true }], true);
      setStatus("Added to your preview. Apply it below if you like it.");
    } catch (e) { setStatus(e instanceof Error ? e.message : "Could not make the picture."); }
  }

  return (
    <>
      <PageHeader title="Website" description="Design, words and pictures for your shop." />
      <Card className="flex flex-wrap items-center gap-4">
        {live && qr ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="QR code for your website" className="size-24 rounded-lg border border-line" />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 font-semibold">Your website is live <Badge tone="success" dot>Live</Badge></p>
              <a href={`/s/${data.slug}`} target="_blank" className="mt-0.5 block break-all text-sm text-muted underline underline-offset-2 hover:text-ink">{data.storeUrl}</a>
              <div className="mt-3 flex flex-wrap gap-2">
                <a className={buttonClass({ variant: "primary" })} href={`/s/${data.slug}`} target="_blank"><ExternalLink />Open website</a>
                <CopyButton text={data.storeUrl} label="Copy link" />
                <a className={buttonClass()} download="shop-qr.png" href={qr}><Download />Download QR</a>
              </div>
            </div>
          </>
        ) : (
          <>
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-subtle text-muted"><Globe className="size-5" /></span>
            <div className="min-w-0 flex-1"><p className="font-semibold">Not live yet</p><p className="text-sm text-muted">{data.missing.length ? `Still needed: ${data.missing.join(", ")}.` : "Everything needed is here."}</p></div>
            {data.missing.length ? <Button onClick={() => go("build")}><MessageCircle />Finish in chat</Button> : <Button variant="primary" disabled={busy} onClick={() => propose([{ type: "publish" }], true)}><Globe />Publish website</Button>}
          </>
        )}
      </Card>

      <Card className="mt-6">
        <div className="flex flex-wrap items-center gap-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand"><WandSparkles aria-hidden className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{data.draft.page ? "Your website has a design made for your business" : "Get a website designed for your business"}</p>
            <p className="text-sm text-muted">{data.designing ? "Designing now. It appears in the preview, finished, in one to two minutes." : data.draft.page ? "Say what should change and Claude reworks it. You see it in the preview before anything goes live." : "Claude designs the whole page around what you sell. You see it in the preview before anything goes live."}</p>
          </div>
          {data.model && !data.draft.page && <Button variant="primary" disabled={busy || data.designing} onClick={() => call("/api/design", {})}>{data.designing ? <Spinner /> : <WandSparkles />}Design my website</Button>}
        </div>
        {data.draft.page && (
          <form className="mt-4 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); void call("/api/design", { brief: note }).then((ok) => ok && setNote("")); }}>
            <Input className="min-w-60 flex-1" aria-label="What should change in your design" placeholder="What should change? For example: make it blue, lighter, more playful" maxLength={300}
              value={note} onChange={(e) => setNote(e.target.value)} disabled={busy || data.designing} />
            {data.model && <Button variant="primary" disabled={busy || data.designing}>{data.designing ? <Spinner /> : <WandSparkles />}{note.trim() ? "Redesign" : "Design again from scratch"}</Button>}
            <Button type="button" disabled={busy || data.designing} onClick={() => propose([{ type: "set_page", html: null }], true)}>Use the standard layout</Button>
          </form>
        )}
      </Card>

      {!data.draft.page && (
        <Card className="mt-6">
          <CardHeader title="Design" description="Pick a layout, then a colour preset or a brand kit made for your shop." />
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {TEMPLATES.map((id) => (
              <button key={id} aria-pressed={template === id} disabled={busy} onClick={() => fields({ template: id })}
                className={cn("relative rounded-xl border bg-surface p-2 text-left transition-colors disabled:opacity-60 sm:p-3", template === id ? "border-brand ring-2 ring-brand/20" : "border-line hover:border-line-strong")}>
                <Mock kind={id} color={colours.main} />
                <p className="mt-2 text-sm font-semibold sm:mt-3">{DESIGNS[id][0]}</p>
                <p className="hidden text-xs text-muted sm:block">{DESIGNS[id][1]}</p>
                {template === id && <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-brand text-white"><Check className="size-3.5" /></span>}
              </button>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-lg bg-canvas p-3">
            {b.brand && <div className="flex -space-x-1">{[colours.main, colours.deep, colours.accent, colours.paper].map((c, i) => <span key={i} className="size-6 rounded-full border-2 border-surface shadow-xs" style={{ background: c }} />)}</div>}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{b.brand ? `Brand kit: ${b.brand.name}` : "Brand kit"}</p>
              <p className="text-xs text-muted">{b.brand ? `${FONT_PAIRS[b.brand.fonts].label} fonts · ${b.brand.motif === "buta" ? "block-print pattern" : "plain"}` : "Setu can design colours and fonts that fit your shop. Or pick a preset colour below."}</p>
            </div>
            {data.model && <Button size="sm" disabled={busy} onClick={() => { go("build"); void say("Design a brand kit for my shop: colours, fonts and style that suit my business."); }}><WandSparkles />{b.brand ? "Try another" : "Design my brand"}</Button>}
          </div>
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Preset colours">
            {THEMES_LIST.map((id) => <Chip key={id} selected={!b.brand && (b.theme ?? "madder") === id} disabled={busy} onClick={() => fields({ theme: id })}><span className="size-4 rounded-full ring-1 ring-inset ring-ink/10" style={{ background: THEMES[id].main }} />{THEMES[id].label}</Chip>)}
          </div>
        </Card>
      )}

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Cover picture" description={data.imageModel ? "AI covers are labelled as illustrations on your site." : undefined} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {data.draft.banner ? <img src={data.draft.banner} alt="Current cover" className="aspect-[3/2] w-full rounded-lg object-cover" /> : (
            <div className="grid aspect-[3/2] place-items-center rounded-lg border border-dashed border-line-strong bg-canvas p-6 text-center text-sm text-muted">No cover yet. Your first product photo is used until you add one.</div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <UploadButton multiple={false} onUploaded={([path]) => void propose([{ type: "set_banner", banner: path }], true)} onError={setStatus}><Upload />Upload my own</UploadButton>
            {data.draft.banner && <Button variant="danger" disabled={busy} onClick={() => propose([{ type: "set_banner", banner: null }], true)}><Trash />Remove</Button>}
          </div>
          {data.imageModel && (
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <Field label="AI cover style" className="min-w-48 flex-1"><Select aria-label="AI cover style" value={style} onChange={(e) => setStyle(e.target.value)}>{BANNERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
              <Button variant="primary" disabled={painting || busy} onClick={paint}>{painting ? <Spinner /> : <Sparkles />}Create with AI</Button>
            </div>
          )}
          {status && (painting || status.startsWith("Added") ? <p role="status" className="mt-3 text-sm text-muted">{status}</p> : <Alert className="mt-3">{status}</Alert>)}
          <h3 className="mt-6 text-sm font-semibold">Gallery <span className="font-normal text-muted">({data.draft.gallery?.length ?? 0} of 6)</span></h3>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {data.draft.gallery?.map((src) => <img key={src} src={src} alt="" className="size-16 rounded-lg object-cover" />)}
            <UploadButton className={buttonClass({ size: "sm" })} onUploaded={(paths) => void propose([{ type: "set_gallery", gallery: [...(data.draft.gallery ?? []), ...paths].slice(0, 6) }], true)} onError={setStatus}><ImagePlus />Add pictures</UploadButton>
            {data.draft.gallery?.length ? <Button size="sm" variant="ghost" disabled={busy} onClick={() => propose([{ type: "set_gallery", gallery: [] }], true)}>Clear</Button> : null}
          </div>
        </Card>

        <Card>
          <form key={`copy-${data.version}-${data.pending?.id}`} onSubmit={(e) => { e.preventDefault(); const v = changed(e.currentTarget, b); if (Object.keys(v).length) void fields(v); }}>
            <CardHeader title="Website words" action={data.model && <Button type="button" size="sm" disabled={busy} onClick={() => { go("build"); void say("Write my website words: headline, tagline, story, questions and answers, and product descriptions."); }}><WandSparkles />Ask Setu to write them</Button>} />
            <div className="space-y-4">
              {COPY.map(([key, label, max]) => <Field key={key} label={label}>
                {max > 140 ? <Textarea name={key} maxLength={max} rows={key === "story" ? 6 : 3} defaultValue={b[key] ?? ""} /> : <Input name={key} maxLength={max} defaultValue={b[key] ?? ""} />}</Field>)}
            </div>
            <div className="mt-5 flex justify-end"><Button variant="primary" disabled={busy}>Preview wording</Button></div>
          </form>
        </Card>

        <Card>
          <form key={`details-${data.version}-${data.pending?.id}`} onSubmit={(e) => { e.preventDefault(); const v = changed(e.currentTarget, b); if (Object.keys(v).length) void fields(v); }}>
            <CardHeader title="Shop details" description="Shown on your website's contact section." />
            <div className="grid gap-4 sm:grid-cols-2">
              {DETAILS.map(([key, label]) => <Field key={key} label={label}><Input name={key} defaultValue={b[key] ?? ""} /></Field>)}
              <Field label="Business type"><Select name="kind" defaultValue={b.kind ?? ""}><option value="">Not set</option><option value="handicraft_textile">Handicraft or textiles</option><option value="food_manufacturer">Food products</option><option value="other_goods">Other goods</option></Select></Field>
            </div>
            <div className="mt-5 flex justify-end"><Button variant="primary" disabled={busy}>Preview details</Button></div>
          </form>
        </Card>

        <Card>
          <CardHeader title="Questions and answers" description="Up to 8, shown near the bottom of your website." />
          <div className="space-y-3">
            {faq.map((item, i) => (
              <div key={i} className="space-y-2 rounded-lg border border-line p-3">
                <Field label={`Question ${i + 1}`}><Input maxLength={140} value={item.q} onChange={(e) => setFaq(faq.map((f, n) => (n === i ? { ...f, q: e.target.value } : f)))} /></Field>
                <Field label={`Answer ${i + 1}`}><Textarea rows={2} maxLength={400} value={item.a} onChange={(e) => setFaq(faq.map((f, n) => (n === i ? { ...f, a: e.target.value } : f)))} /></Field>
                <Button size="sm" variant="ghost" onClick={() => setFaq(faq.filter((_, n) => n !== i))}><Trash />Remove</Button>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap justify-between gap-2">
            <Button disabled={faq.length >= 8} onClick={() => setFaq([...faq, { q: "", a: "" }])}><Plus />Add a question</Button>
            <Button variant="primary" disabled={busy} onClick={() => propose([{ type: "set_faq", faq: faq.filter((f) => f.q.trim() && f.a.trim()) }], true)}>Preview questions</Button>
          </div>
        </Card>
      </div>
    </>
  );
}

function Mock({ kind, color }: { kind: (typeof TEMPLATES)[number]; color: string }) {
  const bar = "rounded-sm bg-line-strong";
  return (
    <div aria-hidden className="h-16 overflow-hidden rounded-lg border border-line bg-white p-1.5 sm:h-24 sm:p-2">
      {kind === "heritage" && <div className="grid h-full grid-cols-2 gap-2"><div className="space-y-1.5 pt-3"><div className="h-2.5 w-full rounded-sm" style={{ background: color }} /><div className={`h-1.5 w-4/5 ${bar}`} /><div className="h-3 w-10 rounded-full" style={{ background: color }} /></div><div className="rounded-t-full border-4 bg-subtle" style={{ borderColor: color }} /></div>}
      {kind === "bazaar" && <div className="flex h-full flex-col justify-center gap-1.5 rounded-md px-3" style={{ background: `linear-gradient(100deg, ${color}, ${color}88)` }}><div className="h-3 w-3/4 rounded-sm bg-white" /><div className="h-1.5 w-1/2 rounded-sm bg-white/70" /><div className="h-3 w-12 rounded-full bg-white" /></div>}
      {kind === "gallery" && <div className="space-y-1.5"><div className="h-3 w-3/4 rounded-sm bg-ink" /><div className={`h-1.5 w-1/2 ${bar}`} /><div className="grid grid-cols-3 gap-1 pt-1">{[0, 1, 2].map((i) => <div key={i} className="aspect-square rounded-sm bg-subtle" />)}</div></div>}
    </div>
  );
}
