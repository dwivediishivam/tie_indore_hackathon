/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { HeroDemo } from "@/components/landing/HeroDemo";
import { BeforeAfter, Showroom } from "@/components/landing/Interactive";
import { Reveal } from "@/components/landing/Reveal";
import { Chip } from "@/components/Chip";
import { Buta, MotifStrip, motifUrl } from "@/components/motifs";
import { CATEGORIES, CHANNELS } from "@/lib/channels";

const REPO = "https://github.com/dwivediishivam/tie_indore_hackathon";

const STEPS = [
  ["Talk", "Say what you make, in Hindi, Hinglish or English. Setu asks what it still needs, one question at a time.", "💬"],
  ["Snap", "Send ordinary phone photos. AI restyles the light and background. Your original stays attached to the product.", "📷"],
  ["Approve", "Every change shows before and after. Nothing is saved or published until you press Apply.", "✅"],
  ["Sell", "Your signed website goes live with a QR code, a bag, WhatsApp orders and your own UPI or payment page.", "🛍️"],
];
const FEATURES: [string, string, string][] = [
  ["Live website", "Three designs, seven colours, collections, product pages, bag, story, gallery, questions and contact. Previewed as you chat.", "sm:col-span-2"],
  ["Photo studio", "Five scenes. Compare with the original before you use it.", ""],
  ["Poster maker", "Three layouts in post and status sizes, with a QR code. Prices come from your signed record.", ""],
  ["AI writer", "Website words, captions, WhatsApp broadcasts and festival greetings. A claim filter blocks things you cannot back up.", "sm:col-span-2"],
  ["Orders and money", "Order inbox, order slips, sales summary, a CSV order book, UPI and payment-page links.", ""],
  ["Compliance guide", "FSSAI, GST, craft GI and related points with sources, marked when you must confirm.", ""],
  ["Bank-ready papers", "A business profile, price list and counter QR card to print or save as PDF.", ""],
  ["Marketplace files", "A product sheet and an ONDC-style catalogue file built from your record.", ""],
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
  ["Channels", "Website · posters · messages · files · connectors"],
];
const STATUS: [string, "LIVE" | "EXPORT" | "SANDBOX" | "NEXT", string][] = [
  ["Chat that builds and publishes your website", "LIVE", "Works here"],
  ["AI studio photos and cover pictures", "LIVE", "Works here, with daily limits"],
  ["Orders on WhatsApp, your UPI ID or your payment page", "LIVE", "Money goes straight to you; it is not confirmed here"],
  ["Product sheet, catalogue file, order book, documents", "EXPORT", "You download and upload them"],
  ["Marketplaces, banks, couriers, government portals", "SANDBOX", "Placeholders that send nothing, with official links"],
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
  ["Are the marketplace and bank connections real?", "Not yet. They are clearly marked sandbox placeholders that send nothing. Each one shows what your record has ready and links to the official site."],
  ["What does the AI see?", "Your chat messages, your draft shop details and the photos you ask it to restyle go to OpenAI. Long numbers, UPI IDs and email addresses are hidden from chat text first. Requests ask OpenAI not to store them."],
  ["Is Reva Chhaap a real shop?", "No. It is a fictional business we made to show the product, inspired by the block-printing craft of Bagh. Its pictures are AI-generated samples."],
];

const Eyebrow = ({ children, light = false }: { children: React.ReactNode; light?: boolean }) => (
  <p className={`flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] ${light ? "text-marigold" : "text-brand"}`}><Buta className="size-3.5" />{children}</p>
);

export default function Landing() {
  const names = CHANNELS.map((c) => c.name);
  return (
    <div className="overflow-x-clip bg-paper">
      <header className="absolute inset-x-0 top-0 z-20">
        <nav className="mx-auto flex max-w-7xl items-center gap-6 px-5 py-5 text-white">
          <Link href="/" className="flex items-center gap-2 font-display text-xl font-semibold"><Buta className="size-6 text-marigold" />Vyapar Setu</Link>
          <div className="ml-auto hidden gap-7 text-sm text-white/75 lg:flex"><a href="#story">The story</a><a href="#studio">Photo studio</a><a href="#showroom">Live shop</a><a href="#infrastructure">Infrastructure</a><a href="#team">Team</a></div>
          <Link href="/app" className="ml-auto rounded-full bg-white px-5 py-2.5 text-sm font-bold text-ink transition hover:bg-marigold lg:ml-0">Open the app</Link>
        </nav>
      </header>

      <section className="relative isolate overflow-hidden bg-night text-white">
        <div aria-hidden className="drift absolute inset-0 -z-10 opacity-[0.07]" style={{ backgroundImage: motifUrl("#f2a93b"), backgroundSize: "96px 96px" }} />
        <div aria-hidden className="absolute -left-40 -top-32 -z-10 size-[620px] rounded-full bg-brand/45 blur-[140px]" />
        <div aria-hidden className="absolute -right-40 top-40 -z-10 size-[560px] rounded-full bg-[#2b3f8f]/55 blur-[140px]" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-28 lg:grid-cols-[0.85fr_1.15fr] lg:pt-36">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-1.5 text-xs font-semibold text-white/85"><span className="size-2 animate-pulse rounded-full bg-marigold" />Digital Infrastructure · TiE BUILD 2036</p>
            <h1 className="mt-6 font-display text-5xl font-semibold leading-[1.02] sm:text-6xl xl:text-7xl">Say it.<br />Your shop is <span className="bg-gradient-to-r from-marigold via-[#ff8a5c] to-[#ff6a7a] bg-clip-text italic text-transparent">online.</span></h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-white/75">A conversation that builds a small business its website, product photos, posters and order desk. Made for the block printer in Bagh, the namkeen maker in Indore and crores of others who know their craft, not web design.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/app" className="rounded-full bg-marigold px-7 py-3.5 text-sm font-bold text-ink shadow-lg shadow-marigold/25 transition hover:-translate-y-0.5">Start building, free →</Link>
              <a href="#showroom" className="rounded-full border border-white/30 px-7 py-3.5 text-sm font-bold transition hover:bg-white/10">See a finished shop</a>
            </div>
            <p className="mt-5 text-sm text-white/50">मेरी दुकान ऑनलाइन करो · No sign-up for this prototype · You approve every change</p>
          </div>
          <HeroDemo />
        </div>
        <MotifStrip color="#fbf6ec" height={30} size={30} />
      </section>

      <section aria-label="Places a shop can grow into" className="border-b border-black/10 bg-white py-5">
        <p className="text-center text-[11px] font-bold uppercase tracking-[0.25em] text-muted">Built to connect with · sandbox placeholders today</p>
        <div className="mt-3 overflow-hidden"><div className="marquee flex w-max gap-10 whitespace-nowrap font-display text-xl text-ink/55">{[...names, ...names].map((n, i) => <span key={i} className="flex items-center gap-10" aria-hidden={i >= names.length}>{n}<Buta className="size-3 text-brand/40" /></span>)}</div></div>
      </section>

      <section id="story" className="mx-auto max-w-7xl px-5 py-24">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <Reveal>
            <Eyebrow>From Madhya Pradesh</Eyebrow>
            <h2 className="mt-4 font-display text-4xl font-semibold leading-tight sm:text-5xl">A craft with a name on the map, and often no shop window</h2>
            <p className="mt-5 text-lg text-muted">In Bagh, in Dhar district, artisans print cloth by hand with carved wooden blocks. “Bagh Prints of Madhya Pradesh” has been a registered Geographical Indication since 2008.</p>
            <p className="mt-4 text-muted">For a small workshop, going online can mean a web designer, a photographer, a copywriter and a stack of forms. We built <b className="text-ink">Reva Chhaap</b>, a made-up block-print shop, to show what one conversation can do instead.</p>
            <p className="mt-5 text-xs text-muted">Sources: <a className="underline" href="https://www.incredibleindia.gov.in/en/madhya-pradesh/bagh-prints-of-madhya-pradesh" target="_blank" rel="noreferrer">Incredible India</a> · <a className="underline" href="https://www.india.gov.in/explore-india/odop/details/bagh-prints-of-madhya-pradesh" target="_blank" rel="noreferrer">India.gov.in ODOP</a> · <a className="underline" href="https://en.wikipedia.org/wiki/Bagh_print" target="_blank" rel="noreferrer">Bagh print</a>. Reva Chhaap does not hold or claim the GI tag.</p>
          </Reveal>
          <Reveal className="relative pb-16 pr-10" delay={150}>
            <img src="/demo/drying.jpg" alt="AI illustration of printed cloth drying in the sun" className="aspect-[4/3] w-full rounded-[28px] object-cover shadow-2xl" />
            <img src="/demo/blocks.jpg" alt="AI illustration of carved wooden printing blocks" className="floaty absolute bottom-0 right-0 aspect-square w-1/2 rounded-[24px] border-8 border-paper object-cover shadow-2xl" />
            <span className="absolute left-3 top-3 rounded-full bg-black/60 px-3 py-1 text-[11px] text-white">AI illustrations</span>
          </Reveal>
        </div>
      </section>

      <section className="border-y border-black/10 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-24">
          <Reveal><Eyebrow>How it works</Eyebrow><h2 className="mt-4 max-w-2xl font-display text-4xl font-semibold sm:text-5xl">Four moves from workshop to website</h2></Reveal>
          <ol className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([name, text, icon], i) => (
              <li key={name}><Reveal delay={i * 120} className="h-full"><div className="relative h-full overflow-hidden rounded-3xl border border-black/10 bg-paper p-6 transition hover:-translate-y-1 hover:shadow-xl">
                <span aria-hidden className="absolute -right-2 -top-6 font-display text-[110px] font-semibold text-brand/10">{i + 1}</span>
                <span aria-hidden className="grid size-12 place-items-center rounded-2xl bg-white text-2xl shadow">{icon}</span>
                <h3 className="mt-5 font-display text-2xl font-semibold">{name}</h3><p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
              </div></Reveal></li>
            ))}
          </ol>
        </div>
      </section>

      <section id="studio" className="bg-indigo-dye text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-24 lg:grid-cols-2">
          <Reveal>
            <Eyebrow light>Photo studio</Eyebrow>
            <h2 className="mt-4 font-display text-4xl font-semibold leading-tight sm:text-5xl">Floor photo in. Catalogue photo out.</h2>
            <p className="mt-5 max-w-md text-lg text-white/75">No studio, lights or photographer. Upload the picture you already took and choose a scene: clean studio, window daylight, teak table, linen or festive.</p>
            <ul className="mt-6 space-y-2 text-white/80">{["You compare before using it", "The picture is labelled “AI-styled”", "Buyers can always open your original"].map((t) => <li key={t} className="flex gap-3"><Buta className="mt-1 size-4 shrink-0 text-marigold" />{t}</li>)}</ul>
            <p className="mt-6 max-w-md text-xs text-white/50">Both pictures here are AI-made samples for the demo shop: a casual phone-style shot, and a restyle of it. AI can alter fine detail, which is why you check.</p>
          </Reveal>
          <Reveal delay={150}><BeforeAfter /></Reveal>
        </div>
        <MotifStrip color="#fbf6ec" height={30} size={30} />
      </section>

      <section id="showroom" className="mx-auto max-w-7xl scroll-mt-4 px-5 py-24"><Reveal><Showroom /></Reveal></section>

      <section className="border-y border-black/10 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-24">
          <Reveal><Eyebrow>Everything from one record</Eyebrow><h2 className="mt-4 max-w-3xl font-display text-4xl font-semibold sm:text-5xl">Change a price once. The website, posters and files follow.</h2></Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(([name, text, span], i) => (
              <Reveal key={name} delay={(i % 4) * 90} className={span}><article className={`relative h-full overflow-hidden rounded-3xl p-6 transition hover:-translate-y-1 ${i === 0 ? "bg-brand text-white" : i === 4 ? "bg-ink text-white" : "border border-black/10 bg-paper"}`}>
                <Buta className={`size-7 ${i === 0 || i === 4 ? "text-marigold" : "text-brand"}`} />
                <h3 className="mt-4 font-display text-2xl font-semibold">{name}</h3>
                <p className={`mt-2 text-sm leading-relaxed ${i === 0 || i === 4 ? "text-white/80" : "text-muted"}`}>{text}</p>
              </article></Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="connections" className="mx-auto max-w-7xl px-5 py-24">
        <Reveal><Eyebrow>One shop, many doors</Eyebrow><h2 className="mt-4 max-w-3xl font-display text-4xl font-semibold sm:text-5xl">{CHANNELS.length} places to grow into, in one list</h2>
          <p className="mt-4 max-w-2xl text-muted">For each one, the app shows what your record already has, what a connection would share, and the official site. Connectors are <Chip kind="SANDBOX" /> placeholders until partners give API access.</p></Reveal>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((category, i) => (
            <Reveal key={category} delay={(i % 4) * 90}><div className="h-full rounded-3xl border border-black/10 bg-white p-5"><h3 className="font-display text-xl font-semibold text-deep">{category}</h3>
              <ul className="mt-3 flex flex-wrap gap-1.5">{CHANNELS.filter((c) => c.category === category).map((c) => <li key={c.id} className="rounded-full bg-soft px-3 py-1 text-xs font-medium">{c.name}</li>)}</ul></div></Reveal>
          ))}
        </div>
      </section>

      <section className="bg-night text-white">
        <div className="mx-auto max-w-7xl px-5 py-24">
          <Reveal><Eyebrow light>Trust is the product</Eyebrow><h2 className="mt-4 max-w-3xl font-display text-4xl font-semibold sm:text-5xl">An AI that runs a business needs brakes</h2></Reveal>
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            {TRUST.map(([name, text], i) => <Reveal key={name} delay={(i % 2) * 120}><article className="h-full rounded-3xl border border-white/10 bg-white/5 p-7"><p className="font-display text-4xl text-marigold">0{i + 1}</p><h3 className="mt-3 text-xl font-bold">{name}</h3><p className="mt-2 text-white/70">{text}</p></article></Reveal>)}
          </div>
          <Link href="/verify" className="mt-8 inline-block rounded-full border border-white/30 px-6 py-3 text-sm font-bold hover:bg-white/10">Try the signature checker →</Link>
        </div>
      </section>

      <section id="infrastructure" className="mx-auto grid max-w-7xl gap-14 px-5 py-24 lg:grid-cols-2">
        <Reveal>
          <Eyebrow>BUILD 2036</Eyebrow>
          <h2 className="mt-4 font-display text-4xl font-semibold leading-tight sm:text-5xl">Not another website builder. A record layer for small business.</h2>
          <p className="mt-5 text-lg text-muted">The idea: an owner describes the business once, owns that record, and carries it to a website today and to marketplaces, lenders and government services as they open up.</p>
          <p className="mt-4 text-muted">Our 2036 aim is that going digital takes a conversation, in any Indian language. Today&apos;s prototype supports Hindi, Hinglish and English, and does not connect to government systems.</p>
        </Reveal>
        <ol className="space-y-3">
          {LAYERS.map(([name, text], i) => (
            <li key={name}><Reveal delay={i * 100}><div className="rounded-2xl p-5 text-white shadow-lg" style={{ background: ["#a5261c", "#8a2418", "#6d140f", "#2b3a6e", "#1d2a52"][i], marginInline: `${(LAYERS.length - 1 - i) * 10}px` }}><p className="font-display text-xl font-semibold">{name}</p><p className="text-sm text-white/75">{text}</p></div></Reveal></li>
          ))}
        </ol>
      </section>

      <section className="border-y border-black/10 bg-white">
        <div className="mx-auto max-w-4xl px-5 py-24">
          <Reveal><Eyebrow>Straight talk</Eyebrow><h2 className="mt-4 font-display text-4xl font-semibold sm:text-5xl">What works today</h2></Reveal>
          <ul className="mt-10 divide-y divide-black/10 rounded-3xl border border-black/10">
            {STATUS.map(([what, kind, note]) => <li key={what} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-5"><span className="w-20"><Chip kind={kind} /></span><span className="min-w-0 flex-1 basis-56 font-semibold">{what}</span><span className="text-sm text-muted">{note}</span></li>)}
          </ul>
        </div>
      </section>

      <section id="team" className="mx-auto max-w-7xl px-5 py-24">
        <Reveal><Eyebrow>Team Spambots</Eyebrow><h2 className="mt-4 font-display text-4xl font-semibold sm:text-5xl">The people behind the bridge</h2></Reveal>
        <ul className="mt-12 grid grid-cols-2 gap-5 lg:grid-cols-4">
          {TEAM.map(([id, name, role], i) => <li key={id}><Reveal delay={i * 100}><div className="overflow-hidden rounded-t-[999px] rounded-b-3xl border-4 border-white bg-white shadow-xl"><img src={`/team/${id}.jpg`} alt={name} className="aspect-[4/5] w-full object-cover" /></div><p className="mt-4 text-center font-display text-xl font-semibold">{name}</p><p className="text-center text-sm text-muted">{role}</p></Reveal></li>)}
        </ul>
      </section>

      <section className="mx-auto max-w-3xl px-5 pb-24">
        <Reveal><h2 className="text-center font-display text-4xl font-semibold">Questions people ask</h2></Reveal>
        <div className="mt-8 space-y-3">{FAQ.map(([q, a]) => <details key={q} className="rounded-2xl border border-black/10 bg-white p-5"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-2 text-muted">{a}</p></details>)}</div>
      </section>

      <section className="relative isolate overflow-hidden bg-brand text-center text-white">
        <div aria-hidden className="drift absolute inset-0 -z-10 opacity-15" style={{ backgroundImage: motifUrl("#fbf6ec"), backgroundSize: "80px 80px" }} />
        <div className="mx-auto max-w-3xl px-5 py-24">
          <h2 className="font-display text-5xl font-semibold leading-tight sm:text-6xl">Your craft is ready.<br />Is your shop?</h2>
          <p className="mt-5 text-lg text-white/85">Start with one sentence about your business, or load the demo shop and look around.</p>
          <Link href="/app" className="mt-8 inline-block rounded-full bg-white px-9 py-4 text-base font-bold text-deep shadow-2xl transition hover:-translate-y-0.5">Open the app →</Link>
        </div>
      </section>

      <footer className="bg-night text-sm text-white/60">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-6 px-5 py-10">
          <div className="max-w-md"><p className="flex items-center gap-2 font-display text-lg text-white"><Buta className="size-5 text-marigold" />Vyapar Setu</p><p className="mt-2">A prototype by Team Spambots for TiE BUILD 2036. Not a government service. It never holds money, and company names above are not partners or endorsers.</p></div>
          <div className="flex flex-wrap items-start gap-6"><Link href="/app">App</Link><Link href="/example">Example shop</Link><Link href="/verify">Verify</Link><a href={REPO} target="_blank" rel="noreferrer">GitHub</a><a href="https://hack2skill.com/event/build2036" target="_blank" rel="noreferrer">BUILD 2036</a></div>
        </div>
      </footer>
    </div>
  );
}
