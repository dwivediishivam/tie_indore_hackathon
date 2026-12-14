"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { Compare } from "../Compare";
import { buttonClass, Chip } from "../ui";

const PIECES = [["saree", "Saree"], ["dupatta", "Dupatta"], ["stole", "Stole"], ["kurta", "Fabric"], ["bedsheet", "Bedsheet"], ["cushion", "Cushions"]] as const;

/** Real against AI, with a drag slider. */
export function PhotoCompare() {
  const [piece, setPiece] = useState<string>("saree");
  const [split, setSplit] = useState(50);
  const label = PIECES.find(([key]) => key === piece)?.[1] ?? "piece";
  return (
    <div className="lightbox">
      <Compare real={`/demo/raw-${piece}.jpg`} ai={`/demo/pro-${piece}.jpg`} name={`the ${label.toLowerCase()} (sample)`} value={split} onChange={setSplit} className="lightbox-view" />
      <p className="drag-hint">Drag the handle, or use the arrow keys.</p>
      <div className="contact-sheet">
        {PIECES.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={piece === key} onClick={() => { setPiece(key); setSplit(50); }}><img src={`/demo/raw-${key}.jpg`} alt="" /><span>{label}</span></button>
        ))}
      </div>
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
        <div className="kit-row" role="group" aria-label="Design">{DESIGNS.map(([id, label]) => <Chip key={id} selected={design === id} onClick={() => setDesign(id)}>{label}</Chip>)}</div>
        <div className="kit-row" role="group" aria-label="Colour">{COLOURS.map(([id, hex]) => <button key={id} type="button" aria-label={`${id} colour`} aria-pressed={colour === id} onClick={() => setColour(id)} className="dye" style={{ background: hex }} />)}</div>
        <div className="cta-row"><a href={`/example?design=${design}&colour=${colour}`} target="_blank" className={buttonClass({ variant: "dark", size: "lg" })}>Open full screen</a><a href="/app" className={buttonClass({ size: "lg" })}>Build yours</a></div>
      </div>
      <div className="handset"><iframe title="Example shop on a phone" loading="lazy" src={`/example?design=${design}&colour=${colour}`} /></div>
    </div>
  );
}
