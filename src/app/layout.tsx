import type { Metadata, Viewport } from "next";
import { Anek_Latin, Courier_Prime, Mukta, Yatra_One } from "next/font/google";
import "./globals.css";

const display = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anek", display: "swap" });
const sans = Mukta({ subsets: ["latin", "devanagari"], weight: ["400", "500", "600", "700", "800"], variable: "--font-mukta", display: "swap" });
const sign = Yatra_One({ subsets: ["latin", "devanagari"], weight: "400", variable: "--font-yatra", display: "swap" });
const slip = Courier_Prime({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-courier", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://tieindorehackathon.vercel.app"),
  title: { default: "Vyapar Setu: say it, and your shop is online", template: "%s · Vyapar Setu" },
  description: "Chat in Hindi, Hinglish or English. Vyapar Setu builds your shop website, turns phone photos into studio shots and prepares your business to sell, market and grow. A prototype by Team Spambots.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${sign.variable} ${slip.variable}`}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
