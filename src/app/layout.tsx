import type { Metadata, Viewport } from "next";
import { Anek_Latin, Baloo_2, Courier_Prime, Mukta, Playfair_Display, Poppins, Yatra_One } from "next/font/google";
import "./globals.css";

const display = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anek", display: "swap" });
const sans = Mukta({ subsets: ["latin", "devanagari"], weight: ["400", "500", "600", "700", "800"], variable: "--font-mukta", display: "swap" });
const sign = Yatra_One({ subsets: ["latin", "devanagari"], weight: "400", variable: "--font-yatra", display: "swap" });
const slip = Courier_Prime({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-courier", display: "swap" });
// Brand-kit fonts (themes.ts FONT_PAIRS): not preloaded, so a page downloads only the ones its shop uses.
const poppins = Poppins({ subsets: ["latin", "devanagari"], weight: ["400", "500", "600", "700", "800"], variable: "--font-poppins", display: "swap", preload: false });
const baloo = Baloo_2({ subsets: ["latin", "devanagari"], variable: "--font-baloo", display: "swap", preload: false });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL("https://tieindorehackathon.vercel.app"),
  title: { default: "Vyapar Setu: say it, and your shop is online", template: "%s · Vyapar Setu" },
  description: "Chat in Hindi, Hinglish or English. Vyapar Setu builds your shop website, turns phone photos into studio shots and prepares your business to sell, market and grow. A prototype by Team Spambots.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${sign.variable} ${slip.variable} ${poppins.variable} ${baloo.variable} ${playfair.variable}`}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
