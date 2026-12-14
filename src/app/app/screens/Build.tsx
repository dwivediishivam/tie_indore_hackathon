"use client";

import { ArrowRight, Camera, Mic, SendHorizontal, Sparkles, Square, Trash, X } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import { Alert, Button, buttonClass, Chip, cn, Segmented, Spinner } from "@/components/ui";
import { Artifact } from "../Artifact";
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
  photos: ["Add photos", null], banner: ["Make a cover picture", "website"], website: ["Open Website", "website"],
  publish: ["Publish my website", null], share: ["Open Marketing", "marketing"], products: ["Open Products", "products"],
  orders: ["Open Orders", "orders"], connectors: ["Open Apps & services", "connections"], data: ["Open Your data", "data"],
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
  const input = useRef<HTMLTextAreaElement>(null);
  // The box grows with the message, up to its max height, then scrolls.
  useEffect(() => {
    const box = input.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${box.scrollHeight}px`;
  }, [message]);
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
      <Segmented label="Chat or preview" className="mx-4 mt-3 flex xl:hidden" value={view} onChange={setView} options={[["chat", "Chat"], ["preview", "Website preview"]]} />
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 p-3 sm:p-4 xl:grid-cols-[minmax(380px,460px)_1fr]">
        <section aria-label="Chat with Setu" className={cn(view === "chat" ? "flex" : "hidden", "min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-xs xl:flex")}>
          <header className="flex items-center gap-3 border-b border-line px-4 py-3">
            <div className="min-w-0 flex-1">
              <h1 className="text-sm font-semibold leading-5">Setu</h1>
              <p className="truncate text-xs text-muted">{data.model ? "Shop assistant · Hindi, Hinglish, English" : "Built-in commands only: no AI model connected"}</p>
            </div>
            {data.chat.length > 0 && <Button variant="ghost" size="sm" disabled={busy} onClick={() => confirm("Clear the chat? Your shop stays as it is.") && call("/api/chat/clear", {})}><Trash />Clear chat</Button>}
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            <Bubble>{data.passport.products.length
              ? `Namaste! What would you like to change in ${data.passport.business.name ?? "your shop"} today? A price, a new product, a photo or your website's look.`
              : "Namaste! I will build your online shop with you. Tell me about your business: what do you make or sell, and where? Type or speak, in any mix of Hindi and English."}</Bubble>
            {empty && !data.passport.products.length && (
              <div className="space-y-2 pt-1">
                <button className="group w-full overflow-hidden rounded-xl border border-line bg-surface text-left transition-colors hover:border-line-strong disabled:opacity-60" disabled={demoBusy} onClick={loadDemo}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/demo/hero.jpg" alt="" className="h-28 w-full object-cover" />
                  <span className="flex items-center gap-3 px-4 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{demoBusy ? "Preparing the demo shop…" : "See a finished example first"}</span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted">Reva Chhaap, a made-up block-print shop from Bagh, Madhya Pradesh. Sample pictures are AI-generated.</span>
                    </span>
                    {demoBusy ? <Spinner className="text-muted" /> : <ArrowRight className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />}
                  </span>
                </button>
                <p className="pt-3 text-xs font-medium text-muted">Or start your own</p>
                {STARTERS.map((s) => <button key={s} className="block w-full rounded-lg border border-line bg-surface px-4 py-2.5 text-left text-sm transition-colors hover:border-line-strong hover:bg-canvas" onClick={() => send(s)}>{s}</button>)}
              </div>
            )}
            {data.chat.map((m, i) => (
              <Fragment key={i}>
                <Bubble mine={m.role === "owner"}>{m.text}</Bubble>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {m.images?.map((src) => <a key={src} href={src} target="_blank" rel="noreferrer" className={cn("block w-fit max-w-[85%]", m.role === "owner" && "ml-auto")}><img src={src} alt={m.text} className="max-h-72 rounded-xl border border-line" /></a>)}
                {m.artifact && <Artifact title={m.artifact.title} html={m.artifact.html} />}
              </Fragment>
            ))}
            {sending && <><Bubble mine>{sending}</Bubble><div className="flex w-fit gap-1 rounded-2xl rounded-bl-md bg-subtle px-4 py-3.5" role="status" aria-label="Setu is typing">{[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-pulse rounded-full bg-faint" style={{ animationDelay: `${i * 0.15}s` }} />)}</div></>}
            {!sending && last?.role === "setu" && (last.action || last.suggestions) && (
              <div className="flex flex-wrap gap-2">
                {last.action && <Chip primary disabled={busy} onClick={() => {
                  if (last.action === "photos") picker.current?.querySelector("input")?.click();
                  else if (last.action === "publish") void send("Publish my website");
                  else go(ACTIONS[last.action!][1]!);
                }}>{ACTIONS[last.action][0]}<ArrowRight /></Chip>}
                {last.suggestions?.map((s) => <Chip key={s} disabled={busy} onClick={() => send(s)}>{s}</Chip>)}
              </div>
            )}
            <Jobs data={data} />
            {data.designing && (
              <div role="status" className="flex w-fit items-center gap-2.5 rounded-2xl rounded-bl-md bg-subtle px-4 py-3 text-sm">
                <Spinner className="text-brand" />Designing your website. This usually takes one to two minutes.
              </div>
            )}
            {tray.map((raw) => <PhotoStudio key={raw} data={data} busy={busy} propose={propose} raw={raw} onDone={() => setTray((t) => t.filter((x) => x !== raw))} />)}
            <div ref={end} />
          </div>
          <div className="space-y-3 border-t border-line p-3">
            <ProposalCard data={data} busy={busy} call={call} compact={tray.length > 0} />
            {(error || uploadError) && <Alert>{error || uploadError}</Alert>}
            {attached.length > 0 && (
              <div className="flex flex-wrap items-start gap-3" aria-label="Photos to send">
                {attached.map((src) => (
                  <figure key={src} className="relative w-16">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="Photo to send" className="size-16 rounded-lg border border-line object-cover" />
                    <button type="button" aria-label="Remove photo" className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-ink text-white ring-2 ring-surface" onClick={() => setAttached((a) => a.filter((x) => x !== src))}><X className="size-3.5" /></button>
                    {data.imageModel && <button type="button" className="mt-1 flex h-6 w-full items-center justify-center gap-1 rounded-md text-xs font-medium text-deep hover:bg-brand-soft" onClick={() => { setAttached((a) => a.filter((x) => x !== src)); setTray((t) => [...t, src]); }}><Sparkles className="size-3" />Studio</button>}
                  </figure>
                ))}
                <p className="self-center text-xs text-muted">Say what they are, or just press Send.</p>
              </div>
            )}
            <form className="flex items-end gap-1.5 rounded-xl border border-line-strong bg-surface p-1.5 shadow-xs transition-colors focus-within:border-brand focus-within:ring-3 focus-within:ring-brand/15" onSubmit={(e) => { e.preventDefault(); void send(message); }}>
              <div ref={picker}><UploadButton iconOnly className={buttonClass({ variant: "ghost", icon: true })} onUploaded={(paths) => setAttached((a) => [...a, ...paths].slice(0, 4))} onError={setUploadError}><Camera className="size-5" /><span className="sr-only">Add product photos</span></UploadButton></div>
              <textarea ref={input} className="max-h-36 min-h-10 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent px-1.5 py-2.5 text-sm leading-5 placeholder:text-faint focus-visible:outline-none" rows={1} aria-label="Message" maxLength={1500} placeholder="Message Setu…" value={message}
                onChange={(e) => setMessage(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(message); } }} />
              {voice && <Button type="button" variant="ghost" icon className="aria-pressed:bg-brand-soft aria-pressed:text-brand" aria-pressed={listening} title="Voice input uses your browser's speech service, which may send audio to the browser maker" onClick={listen}>{listening ? <Square className="size-4 fill-current" /> : <Mic className="size-5" />}<span className="sr-only">Voice input</span></Button>}
              <Button variant="primary" disabled={busy || (!message.trim() && !attached.length)}>{busy && sending ? <Spinner /> : <SendHorizontal />}Send</Button>
            </form>
            <p className="px-1 text-xs text-muted">Nothing changes until you press Apply.</p>
          </div>
        </section>
        <div className={cn(view === "preview" ? "flex" : "hidden", "min-h-0 min-w-0 flex-col xl:flex")}><Preview data={data} go={go} /></div>
      </div>
    </div>
  );
}

function Bubble({ children, mine = false }: { children: React.ReactNode; mine?: boolean }) {
  return <p className={cn("w-fit max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed [overflow-wrap:anywhere]", mine ? "ml-auto rounded-br-md bg-ink text-white" : "rounded-bl-md bg-subtle text-ink")}>{children}</p>;
}
