import QRCode from "qrcode";
import { theme } from "@/lib/themes";
import type { Product, PublicRecord } from "@/lib/schema";

export const HEADLINES = {
  none: "", new: "New arrival", fresh: "Available now", festive: "Festive collection", diwali: "Diwali orders open",
  holi: "Holi orders open", wedding: "Wedding season picks", hindi: "ऑर्डर अब ऑनलाइन",
} as const;
export type Headline = keyof typeof HEADLINES;
export const SIZES = { square: [1080, 1080], portrait: [1080, 1350], story: [1080, 1920] } as const;
export type Size = keyof typeof SIZES;
export const LAYOUTS = { magazine: "Full photo", frame: "Arch frame", collection: "Collection grid" } as const;
export type Layout = keyof typeof LAYOUTS;

const cache = new Map<string, Promise<HTMLImageElement>>();
const loadImage = (src: string) => {
  if (!cache.has(src)) cache.set(src, new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => { cache.delete(src); reject(new Error("image")); };
    image.src = src;
  }));
  return cache.get(src)!;
};

/** Fills a box with a picture without stretching it. */
async function cover(ctx: CanvasRenderingContext2D, src: string, x: number, y: number, w: number, h: number) {
  const image = await loadImage(src);
  const scale = Math.max(w / image.width, h / image.height);
  const sw = w / scale, sh = h / scale;
  ctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, x, y, w, h);
}

/** Poster text comes only from the signed record and fixed headlines, so a price can never be made up. */
export async function drawPoster(canvas: HTMLCanvasElement, record: PublicRecord, product: Product, size: Size, layout: Layout, headline: Headline, storeUrl: string) {
  const [W, H] = SIZES[size];
  Object.assign(canvas, { width: W, height: H });
  const ctx = canvas.getContext("2d")!;
  const t = theme(record.business.theme);
  await document.fonts.ready;
  const display = getComputedStyle(document.body).getPropertyValue("--font-fraunces") || "Georgia";
  const sans = getComputedStyle(document.body).getPropertyValue("--font-jakarta") || "system-ui";
  const font = (weight: number, px: number, family = sans) => (ctx.font = `${weight} ${px}px ${family}, system-ui, sans-serif`);
  const money = (n: number) => `₹${n.toLocaleString("en-IN")}`;
  const qr = document.createElement("canvas");
  await QRCode.toCanvas(qr, storeUrl, { width: 190, margin: 1 });
  const label = HEADLINES[headline];
  ctx.fillStyle = t.paper;
  ctx.fillRect(0, 0, W, H);

  const footer = async (y: number, light: boolean) => {
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.roundRect(W - 258, y, 198, 198, 20); ctx.fill();
    ctx.drawImage(qr, W - 254, y + 4);
    ctx.textAlign = "left";
    ctx.fillStyle = light ? "#fff" : t.deep; font(700, 36); ctx.fillText("Scan to order", 64, y + 130, W - 360);
    ctx.fillStyle = light ? "#ffffffcc" : "#5d554e"; font(500, 28);
    ctx.fillText(record.business.whatsapp ? `WhatsApp ${record.business.whatsapp}` : "", 64, y + 178, W - 360);
  };

  if (layout === "magazine") {
    if (product.photo) await cover(ctx, product.photo, 0, 0, W, H);
    else { ctx.fillStyle = t.main; ctx.fillRect(0, 0, W, H); }
    const top = ctx.createLinearGradient(0, 0, 0, 340);
    top.addColorStop(0, `${t.deep}ee`); top.addColorStop(1, `${t.deep}00`);
    ctx.fillStyle = top; ctx.fillRect(0, 0, W, 340);
    const bottom = ctx.createLinearGradient(0, H - 640, 0, H);
    bottom.addColorStop(0, `${t.deep}00`); bottom.addColorStop(0.5, `${t.deep}e6`); bottom.addColorStop(1, t.deep);
    ctx.fillStyle = bottom; ctx.fillRect(0, H - 640, W, 640);
    ctx.textAlign = "left"; ctx.fillStyle = "#fff";
    font(700, 64, display); ctx.fillText(record.business.name ?? "", 64, 112, W - 128);
    font(600, 32); ctx.fillText([label, record.business.city].filter(Boolean).join("  ·  "), 64, 168, W - 128);
    font(600, 66, display); ctx.fillText(product.name, 64, H - 360, W - 128);
    font(800, 92); ctx.fillText(money(product.price), 64, H - 258);
    const width = ctx.measureText(money(product.price)).width;
    font(500, 36); ctx.fillText(`/ ${product.unit}`, 84 + width, H - 258, W - width - 150);
    await footer(H - 230, true);
  } else if (layout === "frame") {
    ctx.strokeStyle = t.main; ctx.lineWidth = 14; ctx.strokeRect(28, 28, W - 56, H - 56);
    ctx.lineWidth = 3; ctx.strokeRect(52, 52, W - 104, H - 104);
    const extra = (H - 1080) / 2;
    ctx.textAlign = "center";
    ctx.fillStyle = t.deep; font(700, 58, display); ctx.fillText(record.business.name ?? "", W / 2, 140 + extra * 0.4, W - 180);
    ctx.fillStyle = t.accent; font(700, 28); ctx.fillText((label || record.business.city || "").toUpperCase(), W / 2, 190 + extra * 0.4, W - 180);
    const boxW = size === "story" ? 800 : 520, boxH = size === "story" ? 1000 : size === "portrait" ? 700 : 480;
    const x = (W - boxW) / 2, y = 225 + extra * 0.5;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y, boxW, boxH, [boxW / 2, boxW / 2, 24, 24]); ctx.clip();
    if (product.photo) await cover(ctx, product.photo, x, y, boxW, boxH);
    else { ctx.fillStyle = "#e9e1d0"; ctx.fillRect(x, y, boxW, boxH); }
    ctx.restore();
    ctx.lineWidth = 8; ctx.beginPath(); ctx.roundRect(x, y, boxW, boxH, [boxW / 2, boxW / 2, 24, 24]); ctx.stroke();
    ctx.fillStyle = "#211c18"; font(600, 48, display); ctx.fillText(product.name, W / 2, y + boxH + 75, W - 180);
    ctx.fillStyle = t.main; font(800, 58); ctx.fillText(`${money(product.price)} / ${product.unit}`, W / 2, y + boxH + 148, W - 180);
    await footer(H - 268, false);
  } else {
    ctx.fillStyle = t.deep; ctx.fillRect(0, 0, W, H);
    const top = size === "story" ? 330 : 230;
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    font(700, 66, display); ctx.fillText(record.business.name ?? "", W / 2, top - 112, W - 120);
    font(600, 32); ctx.fillText([label || "The collection", record.business.city].filter(Boolean).join("  ·  "), W / 2, top - 55, W - 120);
    const items = [product, ...record.products.filter((p) => p.id !== product.id)].slice(0, 4);
    const gap = 24, cell = (W - 120 - gap) / 2;
    const rowH = Math.min(cell, (H - top - 270 - gap) / 2);
    for (const [i, p] of items.entries()) {
      const x = 60 + (i % 2) * (cell + gap), y = top + Math.floor(i / 2) * (rowH + gap);
      ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, cell, rowH, 22); ctx.clip();
      if (p.photo) await cover(ctx, p.photo, x, y, cell, rowH);
      else { ctx.fillStyle = "#e9e1d0"; ctx.fillRect(x, y, cell, rowH); }
      ctx.fillStyle = "#000000b0"; ctx.fillRect(x, y + rowH - 84, cell, 84);
      ctx.fillStyle = "#fff"; font(600, 26); ctx.fillText(p.name, x + cell / 2, y + rowH - 50, cell - 24);
      font(800, 30); ctx.fillText(money(p.price), x + cell / 2, y + rowH - 14);
      ctx.restore();
    }
    await footer(H - 230, true);
  }
}
