/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { BadgeCheck, ChevronDown, Code, Download, FileText, IndianRupee, type LucideIcon, Presentation, ShieldCheck, Trophy, UserCheck, Video } from "lucide-react";
import { Shutter } from "@/components/landing/Shutter";
import { Bench } from "@/components/landing/Bench";
import { PrintTable } from "@/components/landing/PrintTable";
import { Ledger } from "@/components/landing/Ledger";
import { PhotoCompare, Showroom } from "@/components/landing/Interactive";
import { Street } from "@/components/landing/Street";
import { PublicHeader } from "@/components/PublicHeader";
import { Badge, buttonClass } from "@/components/ui";
import { CHANNELS } from "@/lib/channels";

const PARTNERS = CHANNELS.filter((c) => !c.own);
import "./landing.css";

const REPO = "https://github.com/dwivediishivam/tie_indore_hackathon";

const FEATURES: [string, string][] = [
  ["Live website", "Three designs, seven colours, collections, product pages, bag, story, gallery, questions and contact. Previewed as you chat."],
  ["Photo studio", "Five scenes. Compare with the original before you use it."],
  ["Poster maker", "Three layouts in post and status sizes, with a QR code. Prices come from your signed record."],
  ["AI writer", "Website words, captions, WhatsApp broadcasts and festival greetings. A claim filter blocks things you cannot back up."],
  ["Orders and payments", "Order inbox, order slips, sales summary, a CSV order book, UPI and payment-page links."],
  ["Printouts", "A price list and a counter QR card to print or save as PDF."],
  ["Marketplace files", "A product sheet and an ONDC-style catalogue file built from your record."],
  ["Amazon from chat", "Say “Mera Amazon store jodo”. Setu reads your Seller Central listings, then changes price, stock, title or description after you approve."],
];
const TRUST: [LucideIcon, string, string][] = [
  [UserCheck, "The AI proposes. You decide.", "The model can only suggest changes from a fixed list. One code path can change your record, and it needs your approval of the exact preview you saw."],
  [IndianRupee, "It cannot invent your prices", "A price drafted by AI is accepted only if you typed that number. Payment details, phone numbers and licence numbers are read from your own words, never made up by a model."],
  [BadgeCheck, "Claims need proof", "Words like “GI tag”, “natural dyes”, “pure silk” or “organic” are blocked until there is proof to back them. This version has no proof upload, so they stay off."],
  [ShieldCheck, "Tamper-evident website", "Every published version is signed (Ed25519) and each change is hash-linked. Anyone can check a shop, and an altered record is hidden."],
];
const LAYERS = [
  ["Conversation", "Hindi · Hinglish · English · voice in supported browsers"],
  ["Action gateway", "Typed commands · preview · owner approval"],
  ["Business Passport", "One structured record: business, products, pictures"],
  ["Trust layer", "Signed public record · hash-linked change log · claim filter"],
  ["Channels", "Website · posters · messages · files · Amazon · connectors"],
];
const KIND = { LIVE: ["Live", "success"], EXPORT: ["Export", "info"], NEXT: ["Next", "neutral"] } as const;
const STATUS: [string, keyof typeof KIND, string][] = [
  ["Chat that builds and publishes your website", "LIVE", "Works here"],
  ["Amazon Seller Central from chat: listings, price, stock, title, description", "LIVE", "On the shop's laptop, for one demo listing"],
  ["AI studio photos and cover pictures", "LIVE", "Works here, with daily limits"],
  ["Orders on WhatsApp, your UPI ID or your payment page", "LIVE", "Money goes straight to you; it is not confirmed here"],
  ["Product sheet, catalogue file, order book, printouts", "EXPORT", "You download and upload them"],
  ["Other marketplaces, banks, couriers, government portals", "NEXT", "Placeholders that send nothing, with official links"],
  ["Real partner APIs, seller logins, payment confirmation", "NEXT", "Needs partner approval"],
];
const TEAM = [
  ["janesh", "Janesh Kapoor", "Team Leader · Product and design"],
  ["tushar", "Tushar Chandra", "AI and evaluation"],
];
const FAQ = [
  ["Do I need to know how to make a website?", "No. You describe your business in a chat and check each change before it is applied. You can also edit everything with simple forms."],
  ["Will AI change how my product looks?", "It is asked to change only the background and light, but AI can still get details wrong. So you compare before you use it, the picture is labelled, and buyers can open your original."],
  ["Does Vyapar Setu take my money or a commission?", "This prototype never holds money. Buyers pay your UPI ID or your own payment page, and you confirm the payment in your own bank or gateway app."],
  ["Are the marketplace and bank connections real?", "Not yet, except Amazon Seller Central, which the owner's laptop updates from chat. The rest are clearly marked placeholders that send nothing. Each one shows what your record has ready and links to the official site."],
  ["What does the AI see?", "Your chat messages and draft shop details go to the AI model: Claude, through Claude Code on the team's laptop, for the demo owner's shop, and OpenAI otherwise. Photos you ask it to restyle go to OpenAI. Long numbers, UPI IDs and email addresses are hidden from chat text first."],
  ["Is Reva Chhaap a real shop?", "No. It is a fictional business we made to show the product, inspired by the block-printing craft of Bagh. Its pictures are AI-generated samples."],
];

const SLIDES = "https://claude.ai/artifact/7ysc3R9c6VUTkutCwYMFnc";
const PAPERS: [LucideIcon, string, string, string, boolean][] = [
  [FileText, "/deck/Vyapar_Setu_BUILD2036_Deck.pdf", "Pitch deck", "PDF, 16 slides", false],
  [Download, "/deck/Vyapar_Setu_BUILD2036_Deck.pptx", "Pitch deck", "PowerPoint (.pptx)", true],
  [Presentation, SLIDES, "Claude Slides", "Opens for people the team has shared it with", false],
  [Video, "/demo.mp4", "Demo video", "3 minutes, captioned", false],
  [Code, REPO, "Source code", "GitHub", false],
  [Trophy, "https://hack2skill.com/event/build2036", "TiE BUILD 2036", "Competition page", false],
];
const section = "px-[clamp(1.1rem,5vw,5rem)] py-24";
const card = "rounded-xl border border-line bg-surface p-6 shadow-xs";

export default function Landing() {
  return (
    <main className="bazaar" id="top">
      <PublicHeader wide links={[["#bench", "How it works"], ["#studio", "Photos"], ["#showroom", "Live shop"], ["/shops", "Shops"], ["#papers", "Deck"]]} />
      <Shutter />
      <Bench />

      <section id="story" className="story">
        <div className="story-words">
          <p className="hand hindi">बाघ, ज़िला धार</p>
          <h2>Print your own yard</h2>
          <p>In Bagh, in Madhya Pradesh’s Dhar district, artisans print cloth by hand with carved wooden blocks. “Bagh Prints of Madhya Pradesh” has been a registered Geographical Indication since 2008.</p>
          <p>For a small workshop, going online can mean a web designer, a photographer, a copywriter and a stack of forms. We made up <b>Reva Chhaap</b>, a block-print shop, to show what one conversation can do instead.</p>
          <div className="story-photos">
            <figure><img src="/demo/blocks.jpg" alt="AI illustration of carved wooden printing blocks" /><figcaption>Blocks · AI illustration</figcaption></figure>
            <figure><img src="/demo/drying.jpg" alt="AI illustration of printed cloth drying in the sun" /><figcaption>Drying · AI illustration</figcaption></figure>
          </div>
          <p className="sources">Sources: <a href="https://www.incredibleindia.gov.in/en/madhya-pradesh/bagh-prints-of-madhya-pradesh" target="_blank" rel="noreferrer">Incredible India</a>, <a href="https://www.india.gov.in/explore-india/odop/details/bagh-prints-of-madhya-pradesh" target="_blank" rel="noreferrer">India.gov.in ODOP</a>, <a href="https://en.wikipedia.org/wiki/Bagh_print" target="_blank" rel="noreferrer">Bagh print</a>. Reva Chhaap does not hold or claim the GI tag. The cloth here is a digital toy, not a Bagh design.</p>
        </div>
        <PrintTable />
      </section>

      <section id="studio" className="studio">
        <div className="studio-words">
          <p className="hand hindi">रोशनी बदलिए</p>
          <h2>Floor photo in.<br />Catalogue photo out.</h2>
          <p>No studio, lights or photographer. Upload the picture you already took and pick a scene: clean studio, window daylight, teak table, linen or festive.</p>
          <p className="fine">Both versions here are AI-made samples for the demo shop. AI can alter fine detail, so you compare before using any picture.</p>
        </div>
        <PhotoCompare />
      </section>

      <section id="ledger" className="ledger">
        <header><h2>Change a price once.</h2><p>The website, poster and message follow, and the change goes in the book. Now try changing it the sneaky way.</p></header>
        <Ledger />
      </section>

      <section id="showroom"><Showroom /></section>

      <section className={section} aria-labelledby="features-title">
        <h2 id="features-title">Everything on the shopfront</h2>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(([name, text]) => <li key={name} className={card}><h3 className="text-2xl">{name}</h3><p className="mt-2 text-base text-muted">{text}</p></li>)}
        </ul>
      </section>

      <section id="connections" className="lane">
        <div className="lane-words"><h2>{PARTNERS.length} doors down the same lane</h2><p>For the ones that fit your trade, the app shows what your record already has, what a connection would share, and the official site. Most connectors are <Badge>Next</Badge> placeholders that send nothing until partners give API access. These names are not partners or endorsers.</p></div>
        <Street names={PARTNERS.map((c) => c.name)} />
      </section>

      <section className={`${section} bg-indigo-dye text-white`}>
        <h2 className="max-w-3xl">An AI that runs a business needs brakes</h2>
        <ul className="mt-12 grid gap-x-16 gap-y-10 md:grid-cols-2">
          {TRUST.map(([Icon, name, text]) => (
            <li key={name} className="flex gap-5 border-t border-white/20 pt-6">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 text-marigold"><Icon className="size-5" /></span>
              <div><h3>{name}</h3><p className="mt-2 text-white/80">{text}</p></div>
            </li>
          ))}
        </ul>
      </section>

      <section id="infrastructure" className={`${section} grid items-center gap-[clamp(2rem,5vw,5rem)] md:grid-cols-2`}>
        <div>
          <p className="hand hindi">२०३६ की ओर</p>
          <h2>Under the website sits a record the owner keeps.</h2>
          <p className="mt-5">Describe the business once, own that record, and carry it to a website today and to marketplaces, lenders and government services as they open up. Our 2036 aim is that going digital takes a conversation, in any Indian language. Today’s prototype supports Hindi, Hinglish and English, and does not connect to government systems.</p>
        </div>
        <ol className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
          {[...LAYERS].reverse().map(([name, text], i) => (
            <li key={name} className={`flex flex-col px-6 py-4 ${i ? "border-t border-line" : ""} ${name === "Business Passport" ? "bg-brand-soft" : ""}`}><b className="font-display text-2xl">{name}</b><span className="text-sm text-muted">{text}</span></li>
          ))}
        </ol>
      </section>

      <section className={`${section} pt-0`} aria-labelledby="rates-title">
        <h2 id="rates-title">What works today <span className="hindi text-brand">· आज क्या चलता है</span></h2>
        <ul className="mt-10 divide-y divide-line rounded-xl border border-line bg-surface shadow-xs">
          {STATUS.map(([what, kind, note]) => (
            <li key={what} className="grid gap-x-6 gap-y-1 px-6 py-4 sm:grid-cols-[minmax(0,1fr)_5rem_minmax(0,18rem)] sm:items-center">
              <span className="font-semibold">{what}</span>
              <Badge tone={KIND[kind][1]} dot className="w-fit">{KIND[kind][0]}</Badge>
              <span className="text-sm text-muted">{note}</span>
            </li>
          ))}
        </ul>
      </section>

      <section id="team" className={`${section} grid items-center gap-10 bg-subtle md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16`}>
        <h2>Team Spambots</h2>
        <ul className="grid max-w-2xl grid-cols-2 gap-4">
          {TEAM.map(([id, name, role]) => (
            <li key={id} className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
              <img src={`/team/${id}.jpg`} alt={name} className="aspect-[4/5] w-full object-cover" />
              <div className="p-4"><b className="block font-display text-xl">{name}</b><span className="text-sm text-muted">{role}</span></div>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${section} grid gap-8 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] md:gap-16`}>
        <h2>Asked at the counter</h2>
        <div className="divide-y divide-line border-y border-line">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">{q}<ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none" /></summary>
              <p className="mt-3 text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="papers" className={`${section} bg-subtle`}>
        <h2>Take the papers with you</h2>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PAPERS.map(([Icon, href, title, note, download]) => (
            <li key={href}>
              <a href={href} target={download ? undefined : "_blank"} rel="noreferrer" download={download || undefined} className={`${card} flex h-full items-start gap-4 transition-colors hover:border-line-strong`}>
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand"><Icon className="size-5" /></span>
                <span><b className="block font-display text-2xl leading-tight">{title}</b><span className="text-sm text-muted">{note}</span></span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <footer className="closing">
        <p className="closing-big"><span className="hindi">फिर मिलेंगे</span></p>
        <h2>Your craft is ready. Is your shop?</h2>
        <Link href="/app" className={buttonClass({ size: "lg" })}>Open your shop</Link>
        <p className="closing-fine">A prototype by Team Spambots. Not a government service. It never holds money. <Link href="/shops">Shops</Link> · <Link href="/example">Example shop</Link> · <Link href="/verify">Verify a shop</Link></p>
      </footer>
    </main>
  );
}
