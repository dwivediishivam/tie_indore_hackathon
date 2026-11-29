import Link from "next/link";
import { Chip } from "@/components/Chip";

const LAYERS = [
  ["Business Passport", "One structured record of your business and products. Enter it once. Every detail is marked self-declared."],
  ["Action gateway", "Chat in Hinglish or English. You see before and after, and nothing changes until you approve."],
  ["Trust layer", "Each published record is signed, and changes are hash-linked, so alterations can be detected."],
];

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-12">
      <p className="text-sm font-semibold text-deep">Digital Infrastructure · BUILD 2036</p>
      <h1 className="mt-2 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">Take your small business online once. Update it from one chat.</h1>
      <p className="mt-4 max-w-2xl text-muted">Chat to build your storefront, make posters, take orders and get ready for marketplaces, government registrations and lenders. It all comes from one business record.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/studio" className="btn">Open the studio</Link>
        <Link href="/verify" className="btn-quiet">Check a signed record</Link>
      </div>
      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {LAYERS.map(([name, text], i) => (
          <section key={name} className="card">
            <p className="text-sm font-bold text-deep">0{i + 1}</p>
            <h2 className="mt-1 font-semibold">{name}</h2>
            <p className="mt-2 text-sm text-muted">{text}</p>
          </section>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <span><Chip kind="LIVE" /> works here</span><span><Chip kind="SIMULATED" /> test behaviour only</span>
        <span><Chip kind="EXPORT" /> you send or upload it</span><span><Chip kind="ROADMAP" /> not built</span>
      </div>
    </main>
  );
}
