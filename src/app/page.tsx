/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Shutter } from "@/components/landing/Shutter";
import { Bench } from "@/components/landing/Bench";
import { PrintTable } from "@/components/landing/PrintTable";
import { Ledger } from "@/components/landing/Ledger";
import { PhotoCompare, Showroom } from "@/components/landing/Interactive";
import { Street } from "@/components/landing/Street";
import { Chip } from "@/components/Chip";
import { CHANNELS } from "@/lib/channels";
import "./landing.css";

const REPO = "https://github.com/dwivediishivam/tie_indore_hackathon";

const FEATURES: [string, string, string][] = [
  ["Live website", "Three designs, seven colours, collections, product pages, bag, story, gallery, questions and contact. Previewed as you chat.", "sm:col-span-2"],
  ["Photo studio", "Five scenes. Compare with the original before you use it.", ""],
  ["Poster maker", "Three layouts in post and status sizes, with a QR code. Prices come from your signed record.", ""],
  ["AI writer", "Website words, captions, WhatsApp broadcasts and festival greetings. A claim filter blocks things you cannot back up.", "sm:col-span-2"],
  ["Orders and payments", "Order inbox, order slips, sales summary, a CSV order book, UPI and payment-page links.", ""],
  ["Printouts", "A price list and a counter QR card to print or save as PDF.", ""],
  ["Marketplace files", "A product sheet and an ONDC-style catalogue file built from your record.", ""],
  ["Amazon from chat", "Say “Mera Amazon store jodo”. Setu reads your Seller Central listings, then changes price, stock, title or description after you approve.", ""],
];
const TRUST = [
  ["The AI proposes. You decide.", "The model can only suggest changes from a fixed list. One code path can change your record, and it needs your approval of the exact preview you saw."],
  ["It cannot invent your prices", "A price drafted by AI is accepted only if you typed that number. Payment details, phone numbers and licence numbers are read from your own words, never made up by a model."],
  ["Claims need proof", "Words like “GI tag”, “natural dyes”, “pure silk” or “organic” are blocked until there is proof to back them. This version has no proof upload, so they stay off."],
  ["Tamper-evident website", "Every published version is signed (Ed25519) and each change is hash-linked. Anyone can check a shop, and an altered record is hidden."],
];
const LAYERS = [
  ["Conversation", "Hindi · Hinglish · English · voice in supported browsers"],
  ["Action gateway", "Typed commands · preview · owner approval"],
  ["Business Passport", "One structured record: business, products, pictures"],
  ["Trust layer", "Signed public record · hash-linked change log · claim filter"],
  ["Channels", "Website · posters · messages · files · Amazon · connectors"],
];
const STATUS: [string, "LIVE" | "EXPORT" | "NEXT", string][] = [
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
  ["shivam", "Shivam Dwivedi", "Full-stack and deployment"],
  ["tushar", "Tushar Chandra", "AI and evaluation"],
  ["varsha", "Varsha Bhaskar", "Research, compliance and testing"],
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
const SIGNS = ["s-red", "s-board", "s-yellow", "s-line", "s-blue", "s-line", "s-green", "s-board"];

export default function Landing() {
  return (
    <main className="bazaar" id="top">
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

      <section className="signs" aria-labelledby="signs-title">
        <h2 id="signs-title">Everything on the shopfront</h2>
        <ul>{FEATURES.map(([name, text], i) => <li key={name} className={`sign ${SIGNS[i]}`}><h3>{name}</h3><p>{text}</p></li>)}</ul>
      </section>

      <section id="connections" className="lane">
        <div className="lane-words"><h2>{CHANNELS.length} doors down the same lane</h2><p>For the ones that fit your trade, the app shows what your record already has, what a connection would share, and the official site. Most connectors are <Chip kind="NEXT" /> placeholders that send nothing until partners give API access. These names are not partners or endorsers.</p></div>
        <Street names={CHANNELS.map((c) => c.name)} />
      </section>

      <section className="brakes">
        <h2>An AI that runs a business needs brakes</h2>
        <ol>{TRUST.map(([name, text], i) => <li key={name}><span aria-hidden>{["१", "२", "३", "४"][i]}</span><h3>{name}</h3><p>{text}</p></li>)}</ol>
      </section>

      <section id="infrastructure" className="infra">
        <div>
          <p className="hand hindi">२०३६ की ओर</p>
          <h2>Under the website sits a record the owner keeps.</h2>
          <p>Describe the business once, own that record, and carry it to a website today and to marketplaces, lenders and government services as they open up. Our 2036 aim is that going digital takes a conversation, in any Indian language. Today’s prototype supports Hindi, Hinglish and English, and does not connect to government systems.</p>
        </div>
        <ol className="stack">{[...LAYERS].reverse().map(([name, text]) => <li key={name}><b>{name}</b><span>{text}</span></li>)}</ol>
      </section>

      <section className="rates" aria-labelledby="rates-title">
        <h2 id="rates-title">What works today <span className="hindi">· आज क्या चलता है</span></h2>
        <ul>{STATUS.map(([what, kind, note]) => <li key={what}><span className="rate-what">{what}</span><span className="rate-dots" aria-hidden /><Chip kind={kind} /><span className="rate-note">{note}</span></li>)}</ul>
      </section>

      <section id="team" className="team">
        <h2>Team Spambots</h2>
        <ul>{TEAM.map(([id, name, role]) => <li key={id}><img src={`/team/${id}.jpg`} alt={name} /><b>{name}</b><span>{role}</span></li>)}</ul>
      </section>

      <section className="asks">
        <h2>Asked at the counter</h2>
        <div>{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
      </section>

      <section id="papers" className="papers">
        <h2>Take the papers with you</h2>
        <ul>
          <li><a href="/deck/Vyapar_Setu_BUILD2036_Deck.pdf" target="_blank"><b>Pitch deck</b><span>PDF, 16 slides</span></a></li>
          <li><a href="/deck/Vyapar_Setu_BUILD2036_Deck.pptx" download><b>Pitch deck</b><span>PowerPoint (.pptx)</span></a></li>
          <li><a href={SLIDES} target="_blank" rel="noreferrer"><b>Claude Slides</b><span>Opens for people the team has shared it with</span></a></li>
          <li><a href="/demo.mp4" target="_blank"><b>Demo video</b><span>3 minutes, captioned</span></a></li>
          <li><a href={REPO} target="_blank" rel="noreferrer"><b>Source code</b><span>GitHub</span></a></li>
          <li><a href="https://hack2skill.com/event/build2036" target="_blank" rel="noreferrer"><b>TiE BUILD 2036</b><span>Competition page</span></a></li>
        </ul>
      </section>

      <footer className="closing">
        <p className="closing-big"><span className="hindi">फिर मिलेंगे</span></p>
        <h2>Your craft is ready. Is your shop?</h2>
        <Link href="/app" className="plate plate-yellow">Open your shop</Link>
        <p className="closing-fine">A prototype by Team Spambots. Not a government service. It never holds money. <Link href="/shops">Shops</Link> · <Link href="/example">Example shop</Link> · <Link href="/verify">Verify a shop</Link></p>
      </footer>

      <nav className="counter-bar" aria-label="Main">
        <a href="#top" className="brand">Vyapar Setu</a>
        <a href="#bench">How it works</a>
        <a href="#studio">Photos</a>
        <a href="#showroom">Live shop</a>
        <Link href="/shops">Shops</Link>
        <a href="#papers">Deck</a>
        <Link href="/app" className="go">Open the app</Link>
      </nav>
    </main>
  );
}
