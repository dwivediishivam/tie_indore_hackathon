import type { Business, FONT_STYLES } from "./schema.ts";

export const THEMES = {
  madder: { label: "Madder red", main: "#8e1f1b", deep: "#5c120f", paper: "#fbf6ec", accent: "#c8462c" },
  indigo: { label: "Indigo", main: "#223a70", deep: "#152346", paper: "#f6f4ee", accent: "#c4562f" },
  ink: { label: "Charcoal", main: "#262220", deep: "#100e0d", paper: "#f7f4ef", accent: "#a8432a" },
  red: { label: "Bright red", main: "#b50510", deep: "#74040a", paper: "#fff8f5", accent: "#e8641b" },
  saffron: { label: "Saffron", main: "#a94f00", deep: "#6e3200", paper: "#fff8ee", accent: "#d98200" },
  green: { label: "Forest green", main: "#1b5e3f", deep: "#0f3a27", paper: "#f6f7f0", accent: "#b26a1b" },
  blue: { label: "Blue", main: "#1c4f91", deep: "#10325f", paper: "#f5f8fc", accent: "#d06a1f" },
} as const;
export const theme = (name?: Business["theme"]) => THEMES[name ?? "madder"];
export const themeColor = (name?: Business["theme"]) => theme(name).main;

/** CSS variables from layout.tsx for each brand-kit font style. */
export const FONT_PAIRS: Record<(typeof FONT_STYLES)[number], { label: string; display: string; body: string }> = {
  craft: { label: "Craft", display: "--font-anek", body: "--font-mukta" },
  modern: { label: "Modern", display: "--font-poppins", body: "--font-poppins" },
  friendly: { label: "Friendly", display: "--font-baloo", body: "--font-mukta" },
  elegant: { label: "Elegant", display: "--font-playfair", body: "--font-mukta" },
};

/** A shop's colours and fonts: its brand kit if it has one, else its preset. Colours are darkened until text on them reads clearly. */
export function palette(b: Pick<Business, "theme" | "brand">) {
  const base = b.brand ?? theme(b.theme);
  const paper = luminance(base.paper) >= 0.8 ? base.paper : "#faf8f4";
  return {
    main: readable(readable(base.main, "#ffffff", 4.5), paper, 4.5),
    deep: readable(base.deep, paper, 7),
    accent: readable(base.accent, paper, 3),
    paper,
    fonts: FONT_PAIRS[b.brand?.fonts ?? "craft"],
    motif: b.brand?.motif ?? "buta",
  };
}

/** WCAG contrast ratio of two #rrggbb colours. */
export function contrast(a: string, b: string) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

function readable(color: string, background: string, ratio: number) {
  let out = color;
  for (let i = 0; i < 20 && contrast(out, background) < ratio; i++) out = scale(out, 0.88);
  return out;
}

function luminance(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const scale = (hex: string, by: number) => `#${rgb(hex).map((v) => Math.round(v * by).toString(16).padStart(2, "0")).join("")}`;
