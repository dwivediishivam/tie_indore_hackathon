import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://tieindorehackathon.vercel.app"),
  title: "Vyapar Setu",
  description: "One conversation, one business record, every channel. A prototype by Team Spambots.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <header className="border-b border-neutral-200 print:hidden">
          <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="text-lg font-bold">Vyapar <span className="text-brand">Setu</span></Link>
            <div className="flex gap-4 text-sm font-medium"><Link href="/studio">Studio</Link><Link href="/verify">Verify</Link></div>
          </nav>
        </header>
        {children}
        <footer className="mx-auto max-w-6xl px-4 py-8 text-xs text-muted print:hidden">
          Prototype by Team Spambots for BUILD 2036. Not a government service. Setu never holds money, and no marketplace, bank or government system is connected.
        </footer>
      </body>
    </html>
  );
}
