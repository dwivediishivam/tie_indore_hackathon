"use client";

import { useEffect, useRef, useState } from "react";
import type { PanelProps } from "./shared";

const SAMPLES = [
  "Mera Indore mein namkeen ka business hai, online bechna hai", "Add Ratlami Sev 100 rupees per 500g",
  "Ratlami sev ka price 120 karo", "रतलामी सेव खत्म हो गया", "Ratlami sev is back in stock", "theme green", "publish",
];

/** A made-up business that still goes through the normal preview and approval. */
const SAMPLE_SHOP = [
  { type: "set_business", fields: { name: "Sample Malwa Namkeen", kind: "food_manufacturer", city: "Indore", state: "Madhya Pradesh", whatsapp: "9711878436", description: "A sample Indore namkeen shop used to demonstrate Vyapar Setu.", tagline: "Taste of Indore, ordered online" } },
  { type: "add_product", name: "Ratlami Sev", price: 100, unit: "500g" },
  { type: "add_product", name: "Khatta Meetha Mixture", price: 90, unit: "400g" },
  { type: "add_product", name: "Aloo Bhujia", price: 80, unit: "400g" },
  { type: "publish" },
];

type Recognition = { lang: string; interimResults: boolean; start(): void; stop(): void; onresult: (e: { results: { 0: { 0: { transcript: string } } } }) => void; onend: () => void; onerror: () => void };

export function ChatPanel({ data, busy, call, propose, error }: PanelProps & { error: string }) {
  const [message, setMessage] = useState("");
  const [listening, setListening] = useState(false);
  const [voice, setVoice] = useState<(new () => Recognition) | null>(null);
  const recognition = useRef<Recognition | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const { pending, published } = data;

  useEffect(() => {
    const w = window as unknown as Record<string, new () => Recognition>;
    const found = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (found) setVoice(() => found);
    return () => recognition.current?.stop();
  }, []);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [data.chat.length, pending?.id]);

  /** Speech only fills the box. The owner still reads it, sends it and approves. */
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

  return (
    <section className="card flex h-[75vh] min-h-[540px] min-w-0 flex-col lg:sticky lg:top-4">
      <h1 className="font-semibold">Tell Setu what to change</h1>
      <div className="mt-3 flex-1 space-y-2 overflow-y-auto" aria-live="polite">
        {!data.chat.length && <p className="text-sm text-muted">Write in Hinglish, English or simple Hindi commands.</p>}
        {!data.passport.products.length && !pending && (
          <button className="btn-quiet w-full" disabled={busy} onClick={() => propose(SAMPLE_SHOP)}>Try a sample Indore namkeen shop</button>
        )}
        {data.chat.map((m, i) => <p key={i} className={`w-fit max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${m.role === "owner" ? "ml-auto bg-ink text-white" : "bg-soft"}`}>{m.text}</p>)}
        {pending && (
          <div className="rounded-2xl border-2 border-brand p-3">
            <p className="text-sm font-semibold">Approve these changes?</p>
            <ul className="mt-2 space-y-2">
              {pending.preview.map((c, i) => <li key={i} className="text-sm"><span className="font-medium">{c.label}</span><br /><span className="text-muted line-through">{c.before}</span> <span aria-label="becomes">→</span> <span className="font-semibold">{c.after}</span></li>)}
            </ul>
            {published && <p className="mt-2 text-xs text-muted">Your store is live, so approving also updates and re-signs it.</p>}
            <div className="mt-3 flex gap-2">
              <button className="btn" disabled={busy} onClick={() => call("/api/decision", { proposalId: pending.id, approved: true })}>Approve</button>
              <button className="btn-quiet" disabled={busy} onClick={() => call("/api/decision", { proposalId: pending.id, approved: false })}>Discard</button>
            </div>
          </div>
        )}
        <div ref={end} />
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-deep">{error}</p>}
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">{SAMPLES.map((s) => <button key={s} className="shrink-0 rounded-full border border-neutral-300 px-3 py-1 text-xs" onClick={() => setMessage(s)}>{s}</button>)}</div>
      <form className="mt-2 flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (message.trim() && !busy && (await call("/api/chat", { message }))) setMessage(""); }}>
        <input className="field min-w-0" aria-label="Message" maxLength={600} placeholder="e.g. Ratlami sev ka price 120 karo" value={message} onChange={(e) => setMessage(e.target.value)} />
        {voice && <button type="button" className={`btn-quiet shrink-0 ${listening ? "border-brand text-brand" : ""}`} aria-pressed={listening} title="Voice input uses your browser's speech service, which may send audio to the browser maker" onClick={listen}>{listening ? "Stop" : "🎤"}<span className="sr-only"> voice input</span></button>}
        <button className="btn shrink-0" disabled={busy || !message.trim()}>Send</button>
      </form>
      <p className="mt-1 text-[11px] text-muted">{data.model ? `AI model ${data.model} helps with messages the built-in rules don't understand.` : "Running on built-in language rules. No AI model is connected."}{voice ? " Voice uses your browser's speech service." : ""}</p>
    </section>
  );
}
