import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const display = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap" });
const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://tieindorehackathon.vercel.app"),
  title: { default: "Vyapar Setu: say it, and your shop is online", template: "%s · Vyapar Setu" },
  description: "Chat in Hindi, Hinglish or English. Vyapar Setu builds your shop website, turns phone photos into studio shots and prepares your business to sell, market and grow. A prototype by Team Spambots.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
