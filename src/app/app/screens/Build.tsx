"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { Buta } from "@/components/motifs";
import { Jobs } from "../Jobs";
import { PhotoStudio, UploadButton } from "../PhotoStudio";
import { ProposalCard } from "../Proposal";
import { post, type PanelProps, type ScreenId } from "../shared";
import { Preview } from "./Preview";

const STARTERS = [
  "My shop is called Narmada Weaves, I sell handloom sarees from Maheshwar",
  "Mera Indore mein namkeen ka business hai, online bechna hai",
  "I make block print dupattas in Bagh village and want a website",
];
const ACTIONS: Record<string, [string, ScreenId | null]> = {
  photos: ["Add product photos", null], banner: ["Make a cover picture", "website"], website: ["Edit website design", "website"],
  publish: ["Publish my website", null], share: ["Share and make posters", "marketing"], products: ["Open products", "products"],
  orders: ["Open orders", "orders"], connectors: ["Open connectors", "connections"], data: ["Open your data", "data"],
};

type Recognition = { lang: string; interimResults: boolean; start(): void; stop(): void; onresult: (e: { results: { 0: { 0: { transcript: string } } } }) => void; onend: () => void; onerror: () => void };

export function Build(props: PanelProps & { error: string; sending: string }) {
  const { data, busy, go, say, call, propose, error, sending } = props;
  const [message, setMessage] = useState("");
  const [tray, setTray] = useState<string[]>([]);
  const [attached, setAttached] = useState<string[]>([]);
  const [uploadError, setUploadError] = useState("");
  const [demoBusy, setDemoBusy] = useState(false);
  const [view, setView] = useState<"chat" | "preview">("chat");
  const [listening, setListening] = useState(false);
  const [voice, setVoice] = useState<(new () => Recognition) | null>(null);
  const recognition = useRef<Recognition | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const empty = !data.chat.length && !sending;

  useEffect(() => {
    const w = window as unknown as Record<string, new () => Recognition>;
    const found = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (found) setVoice(() => found);
    return () => recognition.current?.stop();
  }, []);
  useEffect(() => { if (!empty) end.current?.scrollIntoView({ block: "end" }); }, [data.chat.length, data.pending?.id, sending, tray.length, empty]);

  /** Speech only fills the box. The owner still reads it and sends it. */
  function listen() {
    if (listening) return recognition.current?.stop();
    const session = new voice!();
    Object.assign(session, { lang: "hi-IN", interimResults: false });
    session.onresult = (e) => setMessage(e.results[0][0].transcript);
    session.onend = session.onerror = () => setListening(false);
    recognition.current = session;
    setListening(true);
    session.start();
  }

  async function send(text: string) {
    const words = text.trim() || (attached.length ? "Here are my photos." : "");
    if (!words || busy) return;
    const photos = attached;
    setMessage("");
    setAttached([]);
    if (!(await say(words, photos))) { setMessage(text); setAttached(photos); }
  }

  async function loadDemo() {
    setDemoBusy(true);
    setUploadError("");
    try { await post("/api/demo", {}); await call("/api/workspace"); }
    catch (e) { setUploadError(e instanceof Error ? e.message : "Could not load the demo."); }
    finally { setDemoBusy(false); }
  }

  const last = data.chat.at(-1);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mx-3 mt-3 flex gap-1 rounded-lg bg-soft p-1 xl:hidden" role="tablist" aria-label="Chat or preview">
        {(["chat", "preview"] as const).map((v) => <button key={v} role="tab" aria-selected={view === v} className={`flex-1 rounded-md py-1.5 text-sm font-medium transition-colors ${view === v ? "bg-white text-ink shadow-xs" : "text-muted hover:text-ink"}`} onClick={() => setView(v)}>{v === "chat" ? "Chat" : "Website preview"}</button>)}
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 p-3 xl:grid-cols-[minmax(360px,440px)_1fr] xl:p-4">
        <section aria-label="Chat with Setu" className={`${view === "chat" ? "flex" : "hidden"} min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xs xl:flex`}>
          <header className="flex items-center gap-3 border-b border-neutral-200 px-4 py-3">
            <span className="grid size-9 place-items-center rounded-full bg-brand text-white"><Buta className="size-5" /></span>
            <div><h1 className="font-semibold leading-tight">Setu</h1><p className="text-xs text-muted">{data.model ? "Your shop assistant · Hindi, Hinglish, English" : "Built-in commands only: no AI model connected"}</p></div>
            {data.chat.length > 0 && <button className="btn-quiet ml-auto text-xs" disabled={busy} onClick={() => confirm("Clear the chat? Your shop stays as it is.") && call("/api/chat/clear", {})}>Clear chat</button>}
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            <Bubble>{data.passport.products.length
              ? `Namaste! What would you like to change in ${data.passport.business.name ?? "your shop"} today? A price, a new product, a photo or your website's look.`
              : "Namaste! I will build your online shop with you. Tell me about your business: what do you make or sell, and where? Type or speak, in any mix of Hindi and English."}</Bubble>
            {empty && !data.passport.products.length && (
              <div className="space-y-2">
                <button className="w-full overflow-hidden rounded-xl border border-neutral-200 bg-white text-left transition-colors hover:border-neutral-300 hover:bg-paper disabled:opacity-60" disabled={demoBusy} onClick={loadDemo}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/demo/hero.jpg" alt="" className="h-28 w-full object-cover" />
                  <span className="block px-3.5 py-3"><span className="block text-sm font-semibold">{demoBusy ? "Preparing the demo shop…" : "See a finished example first"}</span><span className="mt-0.5 block text-xs leading-relaxed text-muted">Reva Chhaap, a made-up block-print shop from Bagh, Madhya Pradesh. Sample pictures are AI-generated.</span></span>
                </button>
                <p className="pt-3 text-[11px] font-semibold uppercase tracking-wider text-muted">Or start your own</p>
                {STARTERS.map((s) => <button key={s} className="block w-full rounded-lg border border-neutral-200 bg-white px-3.5 py-2.5 text-left text-sm transition-colors hover:border-neutral-300 hover:bg-paper" onClick={() => send(s)}>{s}</button>)}
              </div>
            )}
            {data.chat.map((m, i) => (
              <Fragment key={i}>
                <Bubble mine={m.role === "owner"}>{m.text}</Bubble>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {m.images?.map((src) => <a key={src} href={src} target="_blank" rel="noreferrer" className={`block w-fit max-w-[88%] ${m.role === "owner" ? "ml-auto" : ""}`}><img src={src} alt={m.text} className="max-h-72 rounded-xl border border-neutral-200" /></a>)}
              </Fragment>
            ))}
            {sending && <><Bubble mine>{sending}</Bubble><div className="flex w-fit gap-1 rounded-2xl rounded-bl-md bg-soft px-4 py-3.5" role="status" aria-label="Setu is typing">{[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-pulse rounded-full bg-neutral-500" style={{ animationDelay: `${i * 0.15}s` }} />)}</div></>}
            {!sending && last?.role === "setu" && (last.action || last.suggestions) && (
              <div className="flex flex-wrap gap-2">
                {last.action && <button className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-ink/85 disabled:opacity-50" disabled={busy} onClick={() => {
                  if (last.action === "photos") picker.current?.querySelector("input")?.click();
                  else if (last.action === "publish") void send("Publish my website");
                  else go(ACTIONS[last.action!][1]!);
                }}>{ACTIONS[last.action][0]}</button>}
                {last.suggestions?.map((s) => <button key={s} className="rounded-full border border-neutral-300 bg-white px-3.5 py-1.5 text-xs transition-colors hover:border-neutral-400 hover:bg-paper disabled:opacity-50" disabled={busy} onClick={() => send(s)}>{s}</button>)}
              </div>
            )}
            <Jobs data={data} />
            {tray.map((raw) => <PhotoStudio key={raw} data={data} busy={busy} propose={propose} raw={raw} onDone={() => setTray((t) => t.filter((x) => x !== raw))} />)}
            <div ref={end} />
          </div>
          <div className="space-y-2 border-t border-neutral-200 p-3">
            <ProposalCard data={data} busy={busy} call={call} compact={tray.length > 0} />
            {(error || uploadError) && <p role="alert" className="text-sm text-deep">{error || uploadError}</p>}
            {attached.length > 0 && (
              <div className="flex flex-wrap gap-2" aria-label="Photos to send">
                {attached.map((src) => (
                  <figure key={src} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="Photo to send" className="size-16 rounded-lg border border-neutral-200 object-cover" />
                    <button type="button" aria-label="Remove photo" className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-ink text-xs text-white" onClick={() => setAttached((a) => a.filter((x) => x !== src))}>×</button>
                    {data.imageModel && <button type="button" className="mt-1 block w-full text-center text-[11px] underline" onClick={() => { setAttached((a) => a.filter((x) => x !== src)); setTray((t) => [...t, src]); }}>Studio shot</button>}
                  </figure>
                ))}
                <p className="self-center text-xs text-muted">Say what they are, or just press Send.</p>
              </div>
            )}
            <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); void send(message); }}>
              <div ref={picker}><UploadButton className="btn-quiet size-11 shrink-0 !p-0 text-lg" onUploaded={(paths) => setAttached((a) => [...a, ...paths].slice(0, 4))} onError={setUploadError}><svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8h4l2-3h6l2 3h4v11H3z" /><circle cx="12" cy="13" r="3.5" /></svg><span className="sr-only">Add product photos</span></UploadButton></div>
              <textarea className="field max-h-28 min-h-11 min-w-0 flex-1 resize-none" rows={1} aria-label="Message" maxLength={1500} placeholder="Message Setu…" value={message}
                onChange={(e) => setMessage(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(message); } }} />
              {voice && <button type="button" className={`btn-quiet size-11 shrink-0 !p-0 text-lg ${listening ? "border-brand bg-brand/5 text-brand" : ""}`} aria-pressed={listening} title="Voice input uses your browser's speech service, which may send audio to the browser maker" onClick={listen}>{listening ? <span aria-hidden>■</span> : <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>}<span className="sr-only">Voice input</span></button>}
              <button className="btn h-11 shrink-0" disabled={busy || (!message.trim() && !attached.length)}>Send</button>
            </form>
            <p className="text-xs text-muted">Nothing changes until you press Apply.</p>
          </div>
        </section>
        <div className={`${view === "preview" ? "flex" : "hidden"} min-h-0 min-w-0 flex-col xl:flex`}><Preview data={data} go={go} /></div>
      </div>
    </div>
  );
}

function Bubble({ children, mine = false }: { children: React.ReactNode; mine?: boolean }) {
  return <p className={`w-fit max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed [overflow-wrap:anywhere] ${mine ? "ml-auto rounded-br-md bg-ink text-white" : "rounded-bl-md bg-soft"}`}>{children}</p>;
}
