"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { Buta } from "../motifs";

type Beat = { mine?: boolean; text: string; build: number; wait: number };
const SCRIPT: Beat[] = [
  { text: "Namaste! What do you make, and where?", build: 0, wait: 900 },
  { mine: true, text: "Meri Bagh mein block print ki dukaan hai, naam Reva Chhaap", build: 1, wait: 1800 },
  { text: "Lovely. I have set up your shop with a madder-red design. Add your pieces and prices.", build: 2, wait: 1600 },
  { mine: true, text: "Saree 2450, dupatta 850, stole 550. Photos bhej rahi hoon 📷", build: 3, wait: 2100 },
  { text: "Your phone photos are ready as studio shots. Please check the prints match.", build: 4, wait: 2300 },
  { mine: true, text: "Sab sahi hai. Website live karo!", build: 5, wait: 1400 },
  { text: "Done ✅ Your website is signed and live. Shall I make a WhatsApp poster?", build: 6, wait: 4200 },
];
const ITEMS = [["saree", "Cotton Saree", "₹2,450"], ["dupatta", "Jaal Dupatta", "₹850"], ["stole", "Indigo Stole", "₹550"]];

/** A scripted replay of the flow with the demo shop. It is an illustration, not a live model call. */
export function HeroDemo() {
  const [step, setStep] = useState(1);
  const chat = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setStep(SCRIPT.length); return; }
    const timer = setTimeout(() => setStep((s) => (s >= SCRIPT.length ? 1 : s + 1)), SCRIPT[step - 1].wait);
    return () => clearTimeout(timer);
  }, [step]);
  useEffect(() => { chat.current?.scrollTo({ top: chat.current.scrollHeight, behavior: "smooth" }); }, [step]);

  const build = SCRIPT[step - 1].build;
  const raw = build < 4;
  const next = SCRIPT[step];
  return (
    <figure aria-label="Illustration: a chat turns into a shop website" className="relative">
      <div className="grid overflow-hidden rounded-[28px] border border-white/15 bg-white text-ink shadow-[0_40px_120px_-20px_rgba(0,0,0,0.7)] sm:grid-cols-[0.82fr_1.18fr]">
        <div className="flex h-[300px] flex-col border-neutral-200 bg-[#f8f4ec] sm:h-[480px] sm:border-r">
          <div className="flex items-center gap-2 border-b bg-white px-3 py-2.5"><span className="grid size-7 place-items-center rounded-full bg-brand text-white"><Buta className="size-4" /></span><span className="text-sm font-bold">Setu</span><span className="ml-auto size-2 rounded-full bg-green-500" /></div>
          <div ref={chat} className="flex-1 space-y-2 overflow-hidden p-3">
            {SCRIPT.slice(0, step).map((b) => <p key={b.text} className={`rise w-fit max-w-[90%] rounded-2xl px-3 py-2 text-[12.5px] leading-snug ${b.mine ? "ml-auto rounded-br-sm bg-ink text-white" : "rounded-bl-sm bg-white shadow-sm"}`}>{b.text}</p>)}
            {next && !next.mine && <p className="flex w-fit gap-1 rounded-2xl bg-white px-3 py-2.5 shadow-sm">{[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-bounce rounded-full bg-neutral-400" style={{ animationDelay: `${i * 0.12}s` }} />)}</p>}
          </div>
          <div className="m-2 flex items-center gap-2 rounded-full border bg-white px-3 py-2 text-xs text-muted"><span>📷</span><span className="flex-1 truncate">{next?.mine ? next.text : "Type or speak…"}</span><span>🎤</span></div>
        </div>
        <div className="relative h-[380px] overflow-hidden bg-[#fbf6ec] sm:h-[480px]">
          <div className="flex items-center gap-1.5 border-b border-black/10 bg-white px-3 py-2">{["#ff5f57", "#febc2e", "#28c840"].map((c) => <span key={c} className="size-2.5 rounded-full" style={{ background: c }} />)}<span className="ml-2 flex-1 truncate rounded-full bg-neutral-100 px-3 py-0.5 text-[10px] text-muted">{build >= 6 ? "● live · your shop website" : "preview · not published"}</span></div>
          {build === 0 ? <div className="grid h-[85%] place-items-center p-8 text-center"><p className="font-display text-2xl text-deep/50">Your shop will appear here</p></div> : (
            <div>
              <div className="rise flex items-center justify-between px-4 py-2"><span className="flex items-center gap-1.5 font-display text-sm font-semibold text-brand"><Buta className="size-3.5" />Reva Chhaap</span><span className="rounded-full bg-brand px-2.5 py-0.5 text-[10px] font-bold text-white">Bag</span></div>
              {build >= 2 && (
                <div className="rise grid grid-cols-[1.1fr_1fr] items-center gap-3 px-4 pb-3">
                  <div><p className="text-[9px] font-bold uppercase tracking-[0.2em] text-brand">Bagh, Madhya Pradesh</p><p className="mt-1 font-display text-xl font-semibold leading-tight text-deep sm:text-2xl">Printed by hand, one block at a time</p><span className="mt-2 inline-block rounded-full bg-brand px-3 py-1 text-[10px] font-bold text-white">Shop the collection</span></div>
                  <div className="overflow-hidden rounded-t-full rounded-b-xl border-4 border-brand"><img src="/demo/hero.jpg" alt="" className="h-36 w-full object-cover" /></div>
                </div>
              )}
              {build >= 3 && (
                <div className="grid grid-cols-3 gap-2 border-t border-black/10 px-4 pt-3">
                  {ITEMS.map(([key, name, price], i) => (
                    <div key={key} className="rise" style={{ animationDelay: `${i * 0.12}s` }}>
                      <div className="relative aspect-square overflow-hidden rounded-xl bg-neutral-200">
                        <img src={`/demo/raw-${key}.jpg`} alt="" className="absolute inset-0 size-full object-cover" />
                        <img src={`/demo/pro-${key}.jpg`} alt="" className="absolute inset-0 size-full object-cover transition-[clip-path] duration-1000 ease-in-out" style={{ clipPath: raw ? "inset(0 100% 0 0)" : "inset(0 0 0 0)", transitionDelay: `${i * 0.25}s` }} />
                        <span className="absolute left-1 top-1 rounded-full bg-white/90 px-1.5 text-[8px] font-bold">{raw ? "Phone photo" : "AI-styled"}</span>
                      </div>
                      <p className="mt-1 truncate text-[10px] font-semibold">{name}</p><p className="text-[11px] font-bold text-deep">{price}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {build >= 6 && <div className="stamp absolute bottom-4 right-4 rounded-xl border-[3px] border-green-700 bg-white/95 px-4 py-2 text-center text-green-800 shadow-xl"><p className="font-display text-xl font-bold leading-none">LIVE</p><p className="text-[9px] font-bold uppercase tracking-widest">✓ signed</p></div>}
        </div>
      </div>
      <figcaption className="mt-3 text-center text-xs text-white/50">A replay of the flow using our made-up demo shop. Sample pictures are AI-generated.</figcaption>
    </figure>
  );
}
