import QRCode from "qrcode";
import { themeColor } from "@/lib/themes";
import type { Product, PublicRecord } from "@/lib/schema";

export const HEADLINES = {
  none: "", new: "New in store", fresh: "Available now", festive: "Festive orders open", diwali: "Diwali orders open",
  holi: "Holi orders open", weekend: "Weekend orders open", hindi: "ऑर्डर अब ऑनलाइन",
} as const;
export type Headline = keyof typeof HEADLINES;
export const SIZES = { square: [1080, 1080], story: [1080, 1920] } as const;

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = [""];
  for (const word of text.split(/\s+/)) {
    const next = `${lines.at(-1)} ${word}`.trim();
    if (ctx.measureText(next).width > maxWidth && lines.at(-1)) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines.slice(0, 2);
}

const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = src;
});

/** Poster text comes only from the signed record and fixed headlines, so a price can never be made up. */
export async function drawPoster(canvas: HTMLCanvasElement, record: PublicRecord, product: Product, size: keyof typeof SIZES, headline: Headline, storeUrl: string) {
  const [width, height] = SIZES[size];
  Object.assign(canvas, { width, height });
  const ctx = canvas.getContext("2d")!;
  const color = themeColor(record.business.theme);
  const font = (weight: number, px: number) => (ctx.font = `${weight} ${px}px Poppins, system-ui, sans-serif`);
  const centred = (text: string, y: number, maxWidth = width - 120) => ctx.fillText(text, width / 2, y, maxWidth);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = "center";

  const top = size === "story" ? 260 : 0;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, top + 170);
  if (record.banner) {
    // The banner fills the header; a tint of the store colour keeps the text readable.
    const banner = await loadImage(record.banner);
    const h = top + 170;
    const scale = Math.max(width / banner.width, h / banner.height);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, width, h); ctx.clip();
    ctx.drawImage(banner, (width - banner.width * scale) / 2, (h - banner.height * scale) / 2, banner.width * scale, banner.height * scale);
    ctx.globalAlpha = 0.68; ctx.fillStyle = color; ctx.fillRect(0, 0, width, h);
    ctx.restore();
  }
  ctx.fillStyle = "#fff";
  font(700, 62); centred(record.business.name ?? "", top + 80);
  font(500, 34); centred([HEADLINES[headline], record.business.city].filter(Boolean).join("  ·  "), top + 135);

  const box = size === "story" ? 840 : 500;
  const boxY = top + 200;
  if (product.photo) ctx.drawImage(await loadImage(product.photo), (width - box) / 2, boxY, box, box);
  else {
    ctx.fillStyle = "#f3f3f3";
    ctx.fillRect((width - box) / 2, boxY, box, box);
    ctx.fillStyle = color; font(700, 70);
    wrap(ctx, product.name, box - 60).forEach((line, i) => centred(line, boxY + box / 2 + i * 84, box - 40));
  }

  let y = boxY + box + 80;
  ctx.fillStyle = "#202729"; font(700, 58); centred(product.name, y);
  ctx.fillStyle = color; font(700, 78); centred(`₹${product.price} / ${product.unit}`, y + 95);

  const qr = document.createElement("canvas");
  await QRCode.toCanvas(qr, storeUrl, { width: 180, margin: 1 });
  const footY = height - 220;
  ctx.drawImage(qr, 70, footY);
  ctx.textAlign = "left";
  ctx.fillStyle = "#202729"; font(700, 40); ctx.fillText("Scan to order online", 290, footY + 75);
  ctx.fillStyle = "#616161"; font(500, 32); ctx.fillText(record.business.whatsapp ? `WhatsApp ${record.business.whatsapp}` : "", 290, footY + 130);
}
