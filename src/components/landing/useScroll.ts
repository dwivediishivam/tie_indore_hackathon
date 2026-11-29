"use client";

import { useEffect, useRef, useState } from "react";

export const clamp = (n: number) => Math.max(0, Math.min(1, n));
/** Where p sits between a and b, eased, from 0 to 1. */
export const span = (p: number, a: number, b: number) => {
  const t = clamp((p - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** How far the reader has scrolled through a tall element that holds a sticky stage. */
export function useScrollThrough<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const box = ref.current?.getBoundingClientRect();
      if (box) setProgress(clamp(-box.top / Math.max(1, box.height - innerHeight)));
    };
    const queue = () => { frame ||= requestAnimationFrame(measure); };
    measure();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", queue); removeEventListener("resize", queue); };
  }, []);
  return [ref, progress] as const;
}
