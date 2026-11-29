"use client";

import { useEffect, useRef, useState } from "react";

const PAINT = ["red", "yellow", "blue", "white", "green"];

/** Two rows of enamel plates that slide past each other as the page scrolls. */
export function Street({ names }: { names: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const measure = () => { frame = 0; const box = ref.current?.getBoundingClientRect(); if (box && box.bottom > 0 && box.top < innerHeight) setShift(innerHeight - box.top); };
    const queue = () => { frame ||= requestAnimationFrame(measure); };
    measure();
    addEventListener("scroll", queue, { passive: true });
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", queue); };
  }, []);
  const half = Math.ceil(names.length / 2);
  return (
    <div ref={ref} className="street">
      {[names.slice(0, half), names.slice(half)].map((row, r) => (
        <ul key={r} style={{ transform: `translate3d(${r === 0 ? -shift * 0.42 : -900 + shift * 0.42}px, 0, 0)` }}>
          {[...row, ...row].map((name, i) => <li key={i} aria-hidden={i >= row.length} className={`enamel ${PAINT[(i + r * 2) % PAINT.length]}`}>{name}</li>)}
        </ul>
      ))}
    </div>
  );
}
