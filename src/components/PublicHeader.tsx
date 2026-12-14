import Link from "next/link";
import { buttonClass, Logo } from "./ui";

/** The header shared by the landing page, the shops directory and the verify page; `wide` lines it up with full-bleed pages. */
export function PublicHeader({ links = [], wide = false }: { links?: [href: string, label: string][]; wide?: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur">
      <div className={wide ? "flex h-16 items-center gap-6 px-[clamp(1.1rem,5vw,5rem)]" : "mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6"}>
        <Link href="/" aria-label="Vyapar Setu home"><Logo /></Link>
        <nav aria-label="Main" className="ml-auto hidden items-center gap-6 text-sm font-medium text-muted md:flex">
          {links.map(([href, label]) => <Link key={href} href={href} className="transition-colors hover:text-ink">{label}</Link>)}
        </nav>
        <Link href="/app" className={buttonClass({ variant: "primary", size: "sm", className: "ml-auto md:ml-0" })}>Open the app</Link>
      </div>
    </header>
  );
}
