import Link from "next/link";
import { Chip } from "@/components/Chip";

const LAYERS = [
  ["Business Passport", "One structured record of your business and products. Enter it once. Every detail is marked self-declared."],
  ["Action gateway", "Chat in Hinglish, English or simple Hindi. You see before and after, and nothing changes until you approve."],
  ["Trust layer", "Each published record is signed, and changes are hash-linked, so alterations can be detected."],
];
const STEPS = [
  ["Tell it about your business", "Type or speak: your name, city, WhatsApp number and products."],
  ["Check and approve", "Every change shows before and after. You decide."],
  ["Publish and sell", "Share your store, make posters and take orders."],
];
const TOOLS: [string, string][] = [
  ["Online store", "Products, about, visit and contact pages, four colours, your photos."],
  ["Marketing kit", "Posters, an AI decorative banner, store QR, Hindi and English messages, one-tap sharing."],
  ["Orders and payments", "WhatsApp orders, UPI or your own payment page, order slips and a sales summary."],
  ["Business papers", "Price list, counter QR card and a business profile you can save as PDF."],
  ["Get ready to grow", "See what 19 selling, government and finance services still need from you, with official links."],
  ["Compliance checklist", "FSSAI, GST and related points with sources, marked when they need confirmation."],
];

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-12">
      <p className="text-sm font-semibold text-deep">Digital Infrastructure · BUILD 2036</p>
      <h1 className="mt-2 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">Take your small business online once. Update it from one chat.</h1>
      <p className="mt-4 max-w-2xl text-muted">Chat to build your store, make marketing material, take orders and get ready for marketplaces, government registrations and lenders. It all comes from one business record.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/studio" className="btn">Open the studio</Link>
        <Link href="/verify" className="btn-quiet">Check a signed record</Link>
      </div>
      <ol className="mt-12 grid gap-4 md:grid-cols-3">
        {STEPS.map(([name, text], i) => (
          <li key={name} className="rounded-2xl bg-soft p-4"><p className="text-sm font-bold text-deep">Step {i + 1}</p><h2 className="mt-1 font-semibold">{name}</h2><p className="mt-1 text-sm text-muted">{text}</p></li>
        ))}
      </ol>
      <h2 className="mt-12 text-2xl font-bold">What you get from one record</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TOOLS.map(([name, text]) => <section key={name} className="card"><h3 className="font-semibold">{name}</h3><p className="mt-2 text-sm text-muted">{text}</p></section>)}
      </div>
      <h2 className="mt-12 text-2xl font-bold">Why you can check it</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {LAYERS.map(([name, text], i) => (
          <section key={name} className="card">
            <p className="text-sm font-bold text-deep">0{i + 1}</p>
            <h3 className="mt-1 font-semibold">{name}</h3>
            <p className="mt-2 text-sm text-muted">{text}</p>
          </section>
        ))}
      </div>
      <section className="mt-8 rounded-2xl border border-neutral-200 p-4 text-sm">
        <h2 className="font-semibold">What is not connected yet</h2>
        <p className="mt-1 text-muted">ONDC, marketplaces, banks, payment gateways and government systems are not connected. The studio prepares files and links; you apply on each official site. This is not a government service.</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
          <span><Chip kind="LIVE" /> works here</span><span><Chip kind="SIMULATED" /> test behaviour only</span>
          <span><Chip kind="EXPORT" /> you send or upload it</span><span><Chip kind="ROADMAP" /> not built</span>
        </div>
      </section>
    </main>
  );
}
