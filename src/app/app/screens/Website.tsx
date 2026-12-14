"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { TEMPLATES, THEMES_LIST, type Business, type Faq } from "@/lib/schema";
import { FONT_PAIRS, palette, THEMES } from "@/lib/themes";
import { UploadButton } from "../PhotoStudio";
import { CopyButton, Header, post, type PanelProps } from "../shared";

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

export function Website({ data, busy, propose, say, go }: PanelProps) {
  const b = data.draft.business;
  const colours = palette(b);
  const [qr, setQr] = useState("");
  const [style, setStyle] = useState("workshop");
  const [status, setStatus] = useState("");
  const [faq, setFaq] = useState<Faq>(data.draft.faq ?? []);
  const painting = status.startsWith("Painting");
  const live = Boolean(data.published);
  const fields = (value: Business) => propose([{ type: "set_business", fields: value }], true);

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
      <Header title="Website">Design, words and pictures for your shop.</Header>
      <div className="card flex flex-wrap items-center gap-4">
        {live && qr ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="QR code for your website" className="size-24" />
            <div className="min-w-0 flex-1"><p className="font-semibold text-green-800">● Your website is live</p><a href={`/s/${data.slug}`} target="_blank" className="break-all text-sm underline">{data.storeUrl}</a>
              <div className="mt-2 flex flex-wrap gap-2"><a className="btn text-xs" href={`/s/${data.slug}`} target="_blank">Open website</a><CopyButton text={data.storeUrl} label="Copy link" /><a className="btn-quiet text-xs" download="shop-qr.png" href={qr}>Download QR</a></div></div>
          </>
        ) : (
          <>
            <div className="min-w-0 flex-1"><p className="font-semibold">Not live yet</p><p className="text-sm text-muted">{data.missing.length ? `Still needed: ${data.missing.join(", ")}.` : "Everything needed is here."}</p></div>
            {data.missing.length ? <button className="btn-quiet" onClick={() => go("build")}>Finish in chat</button> : <button className="btn" disabled={busy} onClick={() => propose([{ type: "publish" }], true)}>Publish website</button>}
          </>
        )}
      </div>

      <h2 className="mt-6 font-semibold">Design</h2>
      <div className="mt-2 grid gap-3 sm:grid-cols-3">
        {TEMPLATES.map((id) => (
          <button key={id} aria-pressed={(b.template ?? "heritage") === id} disabled={busy} onClick={() => fields({ template: id })} className={`card text-left ${(b.template ?? "heritage") === id ? "!border-2 !border-brand" : ""}`}>
            <Mock kind={id} color={colours.main} />
            <p className="mt-2 font-semibold">{DESIGNS[id][0]}</p><p className="text-xs text-muted">{DESIGNS[id][1]}</p>
          </button>
        ))}
      </div>
      <div className="card mt-4 flex flex-wrap items-center gap-3">
        {b.brand && <div className="flex -space-x-1">{[colours.main, colours.deep, colours.accent, colours.paper].map((c, i) => <span key={i} className="size-6 rounded-full border-2 border-white shadow-sm" style={{ background: c }} />)}</div>}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{b.brand ? `Brand kit: ${b.brand.name}` : "Brand kit"}</p>
          <p className="text-xs text-muted">{b.brand ? `${FONT_PAIRS[b.brand.fonts].label} fonts · ${b.brand.motif === "buta" ? "block-print pattern" : "plain"}` : "Setu can design colours and fonts that fit your shop. Or pick a preset colour below."}</p>
        </div>
        {data.model && <button className="btn" disabled={busy} onClick={() => { go("build"); void say("Design a brand kit for my shop: colours, fonts and style that suit my business."); }}>{b.brand ? "Try another" : "Design my brand"}</button>}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">{THEMES_LIST.map((id) => <button key={id} aria-pressed={!b.brand && (b.theme ?? "madder") === id} disabled={busy} onClick={() => fields({ theme: id })} className={`flex items-center gap-2 rounded-full border bg-white px-3 py-1.5 text-xs font-medium ${!b.brand && (b.theme ?? "madder") === id ? "border-2 border-ink" : "border-neutral-300"}`}><span className="size-4 rounded-full" style={{ background: THEMES[id].main }} />{THEMES[id].label}</button>)}</div>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <div className="card">
          <h2 className="font-semibold">Cover picture</h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {data.draft.banner ? <img src={data.draft.banner} alt="Current cover" className="mt-2 aspect-[3/2] w-full rounded-xl object-cover" /> : <p className="mt-2 text-sm text-muted">No cover yet. Your first product photo is used until you add one.</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <UploadButton multiple={false} onUploaded={([path]) => void propose([{ type: "set_banner", banner: path }], true)} onError={setStatus}>Upload my own</UploadButton>
            {data.imageModel && <><select className="field w-auto" aria-label="AI cover style" value={style} onChange={(e) => setStyle(e.target.value)}>{BANNERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><button className="btn" disabled={painting || busy} onClick={paint}>Create with AI</button></>}
            {data.draft.banner && <button className="btn-quiet" disabled={busy} onClick={() => propose([{ type: "set_banner", banner: null }], true)}>Remove</button>}
          </div>
          {status && <p role="status" className="mt-2 text-sm">{status}</p>}
          {data.imageModel && <p className="mt-2 text-xs text-muted">AI covers are labelled as illustrations on your site.</p>}
          <h3 className="mt-4 text-sm font-semibold">Gallery ({data.draft.gallery?.length ?? 0}/6)</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {data.draft.gallery?.map((src) => <img key={src} src={src} alt="" className="size-16 rounded-lg object-cover" />)}
            <UploadButton className="btn-quiet text-xs" onUploaded={(paths) => void propose([{ type: "set_gallery", gallery: [...(data.draft.gallery ?? []), ...paths].slice(0, 6) }], true)} onError={setStatus}>Add pictures</UploadButton>
            {data.draft.gallery?.length ? <button className="btn-quiet text-xs" disabled={busy} onClick={() => propose([{ type: "set_gallery", gallery: [] }], true)}>Clear</button> : null}
          </div>
        </div>

        <form key={`copy-${data.version}-${data.pending?.id}`} className="card space-y-2" onSubmit={(e) => { e.preventDefault(); const v = changed(e.currentTarget, b); if (Object.keys(v).length) void fields(v); }}>
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Website words</h2>
            {data.model && <button type="button" className="btn-quiet text-xs" disabled={busy} onClick={() => { go("build"); void say("Write my website words: headline, tagline, story, questions and answers, and product descriptions."); }}>Ask Setu to write them</button>}</div>
          {COPY.map(([key, label, max]) => <label key={key} className="block text-xs font-medium">{label}
            {max > 140 ? <textarea name={key} maxLength={max} rows={key === "story" ? 6 : 3} defaultValue={b[key] ?? ""} className="field mt-1" /> : <input name={key} maxLength={max} defaultValue={b[key] ?? ""} className="field mt-1" />}</label>)}
          <button className="btn w-full" disabled={busy}>Preview wording</button>
        </form>

        <form key={`details-${data.version}-${data.pending?.id}`} className="card grid gap-2 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); const v = changed(e.currentTarget, b); if (Object.keys(v).length) void fields(v); }}>
          <h2 className="font-semibold sm:col-span-2">Shop details</h2>
          {DETAILS.map(([key, label]) => <label key={key} className="text-xs font-medium">{label}<input name={key} defaultValue={b[key] ?? ""} className="field mt-1" /></label>)}
          <label className="text-xs font-medium">Business type<select name="kind" defaultValue={b.kind ?? ""} className="field mt-1"><option value="">Not set</option><option value="handicraft_textile">Handicraft or textiles</option><option value="food_manufacturer">Food products</option><option value="other_goods">Other goods</option></select></label>
          <button className="btn sm:col-span-2" disabled={busy}>Preview details</button>
        </form>

        <div className="card">
          <h2 className="font-semibold">Questions and answers</h2>
          {faq.map((item, i) => (
            <div key={i} className="mt-2 rounded-xl bg-soft p-2">
              <input className="field" aria-label={`Question ${i + 1}`} maxLength={140} value={item.q} onChange={(e) => setFaq(faq.map((f, n) => (n === i ? { ...f, q: e.target.value } : f)))} />
              <textarea className="field mt-1" rows={2} aria-label={`Answer ${i + 1}`} maxLength={400} value={item.a} onChange={(e) => setFaq(faq.map((f, n) => (n === i ? { ...f, a: e.target.value } : f)))} />
              <button className="mt-1 text-xs underline" onClick={() => setFaq(faq.filter((_, n) => n !== i))}>Remove</button>
            </div>
          ))}
          <div className="mt-2 flex gap-2">
            <button className="btn-quiet text-xs" disabled={faq.length >= 8} onClick={() => setFaq([...faq, { q: "", a: "" }])}>Add a question</button>
            <button className="btn text-xs" disabled={busy} onClick={() => propose([{ type: "set_faq", faq: faq.filter((f) => f.q.trim() && f.a.trim()) }], true)}>Preview questions</button>
          </div>
        </div>
      </div>
    </>
  );
}

function Mock({ kind, color }: { kind: (typeof TEMPLATES)[number]; color: string }) {
  const bar = "rounded-sm bg-neutral-300";
  return (
    <div aria-hidden className="h-24 overflow-hidden rounded-lg border bg-white p-2">
      {kind === "heritage" && <div className="grid h-full grid-cols-2 gap-2"><div className="space-y-1.5 pt-3"><div className="h-2.5 w-full rounded-sm" style={{ background: color }} /><div className={`h-1.5 w-4/5 ${bar}`} /><div className="h-3 w-10 rounded-full" style={{ background: color }} /></div><div className="rounded-t-full border-4 bg-neutral-200" style={{ borderColor: color }} /></div>}
      {kind === "bazaar" && <div className="flex h-full flex-col justify-center gap-1.5 rounded-md px-3" style={{ background: `linear-gradient(100deg, ${color}, ${color}88)` }}><div className="h-3 w-3/4 rounded-sm bg-white" /><div className="h-1.5 w-1/2 rounded-sm bg-white/70" /><div className="h-3 w-12 rounded-full bg-white" /></div>}
      {kind === "gallery" && <div className="space-y-1.5"><div className="h-3 w-3/4 rounded-sm bg-neutral-800" /><div className={`h-1.5 w-1/2 ${bar}`} /><div className="grid grid-cols-3 gap-1 pt-1">{[0, 1, 2].map((i) => <div key={i} className="aspect-square rounded-sm bg-neutral-200" />)}</div></div>}
    </div>
  );
}
