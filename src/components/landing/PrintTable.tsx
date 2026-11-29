"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const DYES = [["Madder red", "#a5281b"], ["Iron black", "#1b1714"], ["Indigo", "#1d2f77"]] as const;
const BLOCKS = ["Flower", "Leaf", "Border"] as const;
type Block = (typeof BLOCKS)[number];

/** Draw one carved block, centred on 0,0, about 80 units wide. */
function carve(g: CanvasRenderingContext2D, block: Block) {
  const oval = (x: number, y: number, rx: number, ry: number, turn = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); g.fill(); };
  if (block === "Flower") {
    oval(0, 0, 9, 9);
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; oval(Math.cos(a) * 22, Math.sin(a) * 22, 11, 6, a); oval(Math.cos(a + Math.PI / 8) * 36, Math.sin(a + Math.PI / 8) * 36, 3.4, 3.4); }
  } else if (block === "Leaf") {
    g.beginPath(); g.moveTo(0, -40); g.bezierCurveTo(34, -18, 30, 20, 0, 34); g.bezierCurveTo(-30, 20, -34, -18, 0, -40); g.fill();
    g.save(); g.globalCompositeOperation = "destination-out"; g.lineWidth = 3.5; g.beginPath(); g.moveTo(0, -30); g.lineTo(0, 30);
    for (let y = -16; y < 20; y += 11) { g.moveTo(0, y + 8); g.lineTo(16, y - 3); g.moveTo(0, y + 8); g.lineTo(-16, y - 3); }
    g.stroke(); g.restore();
    g.fillRect(-2, 32, 4, 10);
  } else {
    g.fillRect(-40, -22, 80, 5); g.fillRect(-40, 17, 80, 5);
    for (let x = -30; x <= 30; x += 20) { g.beginPath(); g.moveTo(x, -11); g.lineTo(x + 10, 0); g.lineTo(x, 11); g.lineTo(x - 10, 0); g.fill(); }
  }
}

/** A cloth the visitor can block-print. Each impression is slightly uneven, as by hand. */
export function PrintTable() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [dye, setDye] = useState<string>(DYES[0][1]);
  const [block, setBlock] = useState<Block>("Flower");
  const [count, setCount] = useState(0);

  const press = useCallback((x: number, y: number, which: Block, colour: string, size = 1) => {
    const main = canvas.current?.getContext("2d");
    if (!main) return;
    const tile = document.createElement("canvas");
    tile.width = tile.height = 110;
    const g = tile.getContext("2d");
    if (!g) return;
    g.translate(55, 55);
    g.fillStyle = g.strokeStyle = colour;
    carve(g, which);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 240; i++) { g.globalAlpha = Math.random() * 0.75; g.fillRect(Math.random() * 110, Math.random() * 110, 1 + Math.random() * 2.2, 1 + Math.random() * 2.2); }
    main.save();
    main.translate(x, y);
    main.rotate((Math.random() - 0.5) * 0.07);
    main.scale(size, size);
    main.globalAlpha = 0.86 + Math.random() * 0.12;
    main.drawImage(tile, -55, -55);
    main.restore();
  }, []);

  const sample = useCallback(() => {
    const node = canvas.current;
    if (!node) return;
    node.getContext("2d")?.clearRect(0, 0, node.width, node.height);
    for (let x = 40; x < node.width; x += 76) { press(x, 40, "Border", DYES[1][1]); press(x, node.height - 40, "Border", DYES[1][1]); }
  }, [press]);

  useEffect(() => { sample(); [[170, 180], [300, 290], [170, 400]].forEach(([x, y]) => press(x, y, "Flower", DYES[0][1])); press(300, 180, "Leaf", DYES[1][1]); }, [press, sample]);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - box.left) / box.width) * e.currentTarget.width, y: ((e.clientY - box.top) / box.height) * e.currentTarget.height };
  };
  const stamp = (x: number, y: number) => { press(x, y, block, dye); last.current = { x, y }; setCount((c) => c + 1); };

  const yard = () => {
    const node = canvas.current;
    if (!node) return;
    sample();
    const spots: [number, number][] = [];
    for (let row = 0, y = 150; y < node.height - 120; y += 96, row++) for (let x = 80 + (row % 2) * 55; x < node.width - 50; x += 112) spots.push([x, y]);
    const quick = matchMedia("(prefers-reduced-motion: reduce)").matches;
    spots.forEach(([x, y], i) => setTimeout(() => press(x, y, block === "Border" ? "Flower" : block, dye), quick ? 0 : i * 45));
    setCount((c) => c + spots.length);
  };

  return (
    <div className="print-kit">
      <canvas
        ref={canvas} width={760} height={560} className="cloth"
        role="img" aria-label="A cloth you can block-print. Use the Print a full yard button if you are not using a pointer."
        onPointerDown={(e) => { const at = point(e); stamp(at.x, at.y); }}
        onPointerMove={(e) => { if (e.pointerType !== "mouse" || e.buttons !== 1) return; const at = point(e); if (!last.current || Math.hypot(at.x - last.current.x, at.y - last.current.y) > 84) stamp(at.x, at.y); }}
      />
      <div className="kit-row">
        <div role="group" aria-label="Block">{BLOCKS.map((b) => <button key={b} type="button" aria-pressed={block === b} className="chip-block" onClick={() => setBlock(b)}>{b}</button>)}</div>
        <div role="group" aria-label="Dye">{DYES.map(([name, hex]) => <button key={hex} type="button" aria-label={name} aria-pressed={dye === hex} className="dye" style={{ background: hex }} onClick={() => setDye(hex)} />)}</div>
        <button type="button" className="chip-block" onClick={yard}>Print a full yard</button>
        <button type="button" className="chip-block" onClick={() => { sample(); setCount(0); }}>Fresh cloth</button>
      </div>
      <p className="kit-note" aria-live="polite">{count === 0 ? "Tap or drag on the cloth. No two impressions come out the same." : `${count} impressions. No two came out the same.`}</p>
    </div>
  );
}
