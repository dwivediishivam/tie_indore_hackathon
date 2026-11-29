import type { Business } from "./schema.ts";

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
