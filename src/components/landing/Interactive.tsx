"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";

const PIECES = [["saree", "Saree"], ["dupatta", "Dupatta"], ["stole", "Stole"], ["kurta", "Fabric"], ["bedsheet", "Bedsheet"], ["cushion", "Cushions"]] as const;

/** A lightbox: a lens over the phone photo shows the studio version underneath. */
export function PhotoLens() {
  const [piece, setPiece] = useState<string>("saree");
  const [lens, setLens] = useState({ x: 62, y: 46 });
  const [full, setFull] = useState(false);
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setLens({ x: Math.max(0, Math.min(100, ((e.clientX - box.left) / box.width) * 100)), y: Math.max(0, Math.min(100, ((e.clientY - box.top) / box.height) * 100)) });
  };
  const arrows = (e: React.KeyboardEvent) => {
    const step: Record<string, [number, number]> = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] };
    const by = step[e.key];
    if (!by) return;
    e.preventDefault();
    setLens((l) => ({ x: Math.max(0, Math.min(100, l.x + by[0])), y: Math.max(0, Math.min(100, l.y + by[1])) }));
  };
  return (
    <div className="lightbox">
      <div className="lightbox-view" tabIndex={0} role="group" aria-label="Move the lens with your pointer or arrow keys to see the studio version" onPointerMove={move} onPointerDown={move} onKeyDown={arrows}>
        <img src={`/demo/raw-${piece}.jpg`} alt={`Phone-style ${piece} picture (sample)`} />
        <img src={`/demo/pro-${piece}.jpg`} alt={`Studio-style ${piece} picture (AI-styled sample)`} className="developed" style={{ clipPath: full ? "circle(150% at 50% 50%)" : `circle(21% at ${lens.x}% ${lens.y}%)` }} />
        {!full && <span aria-hidden className="loupe" style={{ left: `${lens.x}%`, top: `${lens.y}%` }} />}
        <span className="stick-label">{full ? "AI-styled" : "Phone photo · lens shows AI-styled"}</span>
      </div>
      <div className="contact-sheet">
        {PIECES.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={piece === key} onClick={() => { setPiece(key); setFull(false); }}><img src={`/demo/raw-${key}.jpg`} alt="" /><span>{label}</span></button>
        ))}
      </div>
      <button type="button" className="plate plate-yellow" onClick={() => setFull((f) => !f)}>{full ? "Back to the phone photo" : "Develop the whole picture"}</button>
    </div>
  );
}

const DESIGNS = [["heritage", "Heritage"], ["bazaar", "Bazaar"], ["gallery", "Gallery"]] as const;
const COLOURS = [["madder", "#8e1f1b"], ["indigo", "#26356b"], ["ink", "#26211f"], ["saffron", "#b4500a"], ["green", "#1f5b43"]] as const;

/** The real storefront component, running inside a phone. */
export function Showroom() {
  const [design, setDesign] = useState("heritage");
  const [colour, setColour] = useState("madder");
  return (
    <div className="showroom">
      <div className="showroom-words">
        <p className="hand hindi">अंदर आइए</p>
        <h2>Walk into the shop</h2>
        <p>This phone runs the same storefront your buyers get: collections, product pages, a bag, the original-photo toggle, story, questions and contact. Scroll inside it, then repaint it.</p>
        <div className="kit-row">{DESIGNS.map(([id, label]) => <button key={id} type="button" aria-pressed={design === id} onClick={() => setDesign(id)} className="chip-block">{label}</button>)}</div>
        <div className="kit-row">{COLOURS.map(([id, hex]) => <button key={id} type="button" aria-label={`${id} colour`} aria-pressed={colour === id} onClick={() => setColour(id)} className="dye" style={{ background: hex }} />)}</div>
        <div className="cta-row"><a href={`/example?design=${design}&colour=${colour}`} target="_blank" className="plate plate-ink">Open full screen</a><a href="/app" className="plate plate-line">Build yours</a></div>
      </div>
      <div className="handset"><iframe title="Example shop on a phone" loading="lazy" src={`/example?design=${design}&colour=${colour}`} /></div>
    </div>
  );
}
