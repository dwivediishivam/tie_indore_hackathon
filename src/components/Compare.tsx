"use client";

/* eslint-disable @next/next/no-img-element */
import { ChevronsLeftRight } from "lucide-react";
import { useState } from "react";

const limit = (n: number) => Math.max(0, Math.min(100, n));

/** Drag the handle to compare the real photo (left) with the AI-styled one (right). */
export function Compare({ real, ai, name, value, onChange, className = "" }: {
  real: string; ai: string; name: string; value?: number; onChange?: (split: number) => void; className?: string;
}) {
  const [own, setOwn] = useState(50);
  const split = value ?? own;
  const set = (n: number) => { const next = Math.round(limit(n)); setOwn(next); onChange?.(next); };
  const follow = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    set(((e.clientX - box.left) / box.width) * 100);
  };
  const keys = (e: React.KeyboardEvent) => {
    const to: Record<string, number> = { ArrowLeft: split - 5, ArrowDown: split - 5, ArrowRight: split + 5, ArrowUp: split + 5, Home: 0, End: 100 };
    if (!(e.key in to)) return;
    e.preventDefault();
    set(to[e.key]);
  };
  const label = "absolute top-2 rounded-full px-2.5 py-0.5 text-xs font-semibold shadow-sm transition-opacity";
  return (
    <div
      role="slider" tabIndex={0} aria-label={`Compare the real photo and the AI-styled photo of ${name}`}
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={split} aria-valuetext={`${split}% real photo, ${100 - split}% AI-styled`}
      onKeyDown={keys}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); follow(e); }}
      onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) follow(e); }}
      className={`relative aspect-square w-full cursor-ew-resize touch-pan-y select-none overflow-hidden bg-subtle ${className}`}
    >
      <img src={ai} alt={`${name}, AI-styled`} draggable={false} className="pointer-events-none absolute inset-0 size-full object-cover" />
      <img src={real} alt={`${name}, real photo`} draggable={false} className="pointer-events-none absolute inset-0 size-full object-cover" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }} />
      <span className={`${label} left-2 bg-ink text-white`} style={{ opacity: split > 12 ? 1 : 0 }}>Real photo</span>
      <span className={`${label} right-2 bg-marigold text-ink`} style={{ opacity: split < 88 ? 1 : 0 }}>AI-styled</span>
      <span aria-hidden className="pointer-events-none absolute inset-y-0 -ml-0.5 w-1 bg-white shadow-[0_0_10px_rgba(0,0,0,0.55)]" style={{ left: `${split}%` }} />
      <span aria-hidden className="pointer-events-none absolute top-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-ink text-white shadow-lg" style={{ left: `clamp(20px, ${split}%, calc(100% - 20px))` }}><ChevronsLeftRight className="size-5" /></span>
    </div>
  );
}
