"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { mix, span, useScrollThrough } from "./useScroll";

const CHAPTERS = [
  { at: 0, hindi: "बोलिए", title: "You talk", text: "“Meri Bagh mein block print ki dukaan hai.” Setu asks only for what is still missing. Prices and payment details come from your words, never from a model’s guess." },
  { at: 0.2, hindi: "फ़ोटो", title: "Your phone photo grows up", text: "AI restyles the light and the background. You compare before using it, it is labelled “AI-styled”, and buyers can still open your original." },
  { at: 0.42, hindi: "दुकान", title: "The shop puts itself together", text: "Pages, collections, a bag, your story and WhatsApp orders. You see each change before and after, and nothing goes live until you press Apply." },
  { at: 0.63, hindi: "मोहर", title: "Then it gets a seal", text: "The published record is signed, so an altered copy fails the check. The same record then makes your poster, with the same price on it." },
  { at: 0.81, hindi: "ऑर्डर", title: "And someone orders", text: "The buyer fills a bag and sends the order. Money goes straight to your UPI ID or payment page. You confirm it in your own bank app; Vyapar Setu never holds it." },
];

type Place = { x: number; y: number; s?: number; r?: number };
const LAYOUT = {
  wide: { w: 1000, h: 640, chatStart: { x: 230, y: 90, s: 1.5 }, chat: { x: 10, y: 30 }, chatLate: { x: 10, y: 6, s: 0.82 }, photo: { x: 366, y: 110, r: -4 }, photoEnd: { x: 711, y: 73, s: 0.9185, r: 0 }, phone: { x: 690, y: 14 }, poster: { x: 380, y: 76, r: 3 }, order: { x: 24, y: 300, r: -3 }, stamp: { x: 560, y: 440 } },
  tall: { w: 420, h: 640, chatStart: { x: 12, y: 30, s: 1.32 }, chat: { x: 6, y: 0 }, chatLate: { x: 6, y: -6, s: 0.62 }, photo: { x: 70, y: 250, r: -4 }, photoEnd: { x: 163, y: 135, s: 0.9185, r: 0 }, phone: { x: 142, y: 76 }, poster: { x: 2, y: 214, s: 0.72, r: -4 }, order: { x: 2, y: 430, s: 0.78, r: -2 }, stamp: { x: 262, y: 520 } },
};

const at = (p: Place, extra: CSSProperties = {}): CSSProperties => ({ transform: `translate3d(${p.x}px, ${p.y}px, 0) rotate(${p.r ?? 0}deg) scale(${p.s ?? 1})`, ...extra });
const between = (a: Place, b: Place, t: number): Place => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), s: mix(a.s ?? 1, b.s ?? 1, t), r: mix(a.r ?? 0, b.r ?? 0, t) });

/** One table. The chat, photo, shop, seal and order slip stay on it and move as the story goes on. */
export function Bench() {
  const [ref, p] = useScrollThrough<HTMLElement>();
  const table = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ key: keyof typeof LAYOUT; scale: number }>({ key: "wide", scale: 1 });
  useEffect(() => {
    const node = table.current;
    if (!node) return;
    const watch = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const key = width < 640 ? "tall" : "wide";
      setFit({ key, scale: Math.min(width / LAYOUT[key].w, height / LAYOUT[key].h, 1.15) });
    });
    watch.observe(node);
    return () => watch.disconnect();
  }, []);

  const L = LAYOUT[fit.key];
  const chapter = CHAPTERS.reduce((found, c, i) => (p >= c.at ? i : found), 0);
  const slips = [true, p > 0.05, p > 0.1, p > 0.66];
  const photoIn = span(p, 0.19, 0.26);
  const wash = span(p, 0.28, 0.4);
  const phoneIn = span(p, 0.42, 0.52);
  const dock = span(p, 0.47, 0.57);
  const tag = span(p, 0.38, 0.43) * (1 - dock);
  const sealed = span(p, 0.64, 0.68);
  const poster = span(p, 0.7, 0.77);
  const order = span(p, 0.84, 0.93);
  const chat = between(between(L.chatStart, L.chat, span(p, 0.14, 0.22)), L.chatLate, span(p, 0.74, 0.84));

  return (
    <section ref={ref} id="bench" className="bench" aria-label="How a chat becomes a shop">
      <div className="bench-stage">
        <div className="bench-words">
          {CHAPTERS.map((c, i) => (
            <article key={c.title} className={i === chapter ? "on" : ""}>
              <p className="hand hindi">{c.hindi}</p>
              <h2>{c.title}</h2>
              <p>{c.text}</p>
            </article>
          ))}
          <div className="thread" aria-hidden><span style={{ transform: `scaleX(${p})` }} /></div>
        </div>
        <div ref={table} className="bench-table" aria-hidden>
          <div className="bench-board" style={{ width: L.w, height: L.h, transform: `translate(-50%, -50%) scale(${fit.scale})` }}>
            <div className="obj chat" style={at(chat, { opacity: fit.key === "tall" ? 1 - span(p, 0.18, 0.24) : 1 })}>
              {[["me", "Meri Bagh mein block print ki dukaan hai, naam Reva Chhaap"], ["setu", "Lovely. What do you sell, and at what price?"], ["me", "Saree 2450, dupatta 850, stole 550"], ["setu", "Shop is ready to publish. Shall I?"]].map(([who, text], i) => (
                <p key={text} className={`slip ${who} ${slips[i] ? "in" : ""}`}><small>{who === "me" ? "You" : "Setu"}</small>{text}</p>
              ))}
            </div>

            <div className="obj phone-mock" style={at({ x: L.phone.x, y: mix(L.h + 40, L.phone.y, phoneIn) }, { opacity: span(p, 0.42, 0.45) })}>
              <div className="phone-head"><b>Reva Chhaap</b><span>Bag {order > 0.4 ? "1" : "0"}</span></div>
              <div className="phone-hero" />
              <p className="phone-title">Printed by hand, one block at a time</p>
              <div className="phone-grid">
                {[["saree", "₹2,450"], ["dupatta", "₹850"], ["stole", "₹550"]].map(([key, price], i) => {
                  const t = span(p, 0.52 + i * 0.025, 0.57 + i * 0.025);
                  return <div key={key} style={{ opacity: t, transform: `translateY(${(1 - t) * 26}px)` }}><img src={`/demo/pro-${key}.jpg`} alt="" /><b>{price}</b></div>;
                })}
              </div>
              <div className="phone-buy" style={{ opacity: span(p, 0.57, 0.61) }}>Order on WhatsApp</div>
            </div>

            <div className="obj print-photo" style={at(between({ ...L.photo, y: mix(-360, L.photo.y, photoIn) }, L.photoEnd, dock), { opacity: photoIn, padding: 10 * (1 - dock) })}>
              <div className="print-window" style={{ height: mix(250, 259, dock) }}>
                <img src="/demo/raw-saree.jpg" alt="" />
                <img src="/demo/pro-saree.jpg" alt="" style={{ clipPath: `inset(0 ${(1 - wash) * 100}% 0 0)` }} />
                {wash > 0.01 && wash < 0.99 && <span className="squeegee" style={{ left: `${wash * 100}%` }} />}
              </div>
              <p style={{ opacity: 1 - dock, maxHeight: 32 * (1 - dock), paddingTop: 7 * (1 - dock) }}>{wash < 0.5 ? "your phone photo" : "AI-styled · original kept"}</p>
              <span className="price-tag" style={{ opacity: tag, transform: `rotate(${mix(-60, 9, tag)}deg)` }}>₹2,450</span>
            </div>

            <div className="obj poster" style={at({ ...L.poster, y: mix(L.h + 60, L.poster.y, poster), r: L.poster.r }, { opacity: poster })}>
              <p className="poster-top">त्योहार के लिए</p>
              <img src="/demo/pro-dupatta.jpg" alt="" />
              <p className="poster-name">Jaal Dupatta</p>
              <p className="poster-price">₹850</p>
              <p className="poster-foot">Reva Chhaap · scan to shop</p>
            </div>

            <div className="obj seal" style={at({ ...L.stamp, s: mix(2.6, 1, sealed), r: -14 }, { opacity: sealed })}><b>SIGNED</b><span>Ed25519 · check it yourself</span></div>

            <div className="obj order-slip" style={at({ ...L.order, y: mix(L.h + 40, L.order.y, order) }, { opacity: order })}>
              <p><b>नया ऑर्डर / New order</b></p>
              <p><span>Jaal Dupatta × 1</span><span>₹850</span></p>
              <p><span>Pay to</span><span>your own UPI</span></p>
              <p><span>Payment</span><span>you confirm it</span></p>
              <p className="slip-foot">sample order, made-up shop</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
