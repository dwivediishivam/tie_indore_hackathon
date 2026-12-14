"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import { Button } from "../ui";

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const START = [2450];

async function fingerprint(text: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
/** Each entry's fingerprint covers the one before it. */
async function chain(prices: number[]) {
  const out: string[] = [];
  for (const price of prices) out.push(await fingerprint(`${out.at(-1) ?? "start"}|saree|${price}`));
  return out;
}

/** Change a price once and watch everything follow; or edit the record behind its back. */
export function Ledger() {
  const [prices, setPrices] = useState<number[]>(START);
  const [sealed, setSealed] = useState<string[]>([]);
  const [draft, setDraft] = useState("2600");
  const [forged, setForged] = useState<number | null>(null);
  const [broken, setBroken] = useState(false);
  const price = prices.at(-1) ?? START[0];
  const shown = forged ?? price;
  const next = Number(draft);
  const valid = Number.isInteger(next) && next >= 1 && next <= 999999 && next !== price;

  useEffect(() => { let live = true; chain(prices).then((c) => { if (live) setSealed(c); }); return () => { live = false; }; }, [prices]);
  useEffect(() => {
    if (forged === null) { setBroken(false); return; }
    let live = true;
    chain([...prices.slice(0, -1), forged]).then((c) => { if (live) setBroken(c.at(-1) !== sealed.at(-1)); });
    return () => { live = false; };
  }, [forged, prices, sealed]);

  return (
    <div className="ledger-wrap">
      <form className="counter" onSubmit={(e) => { e.preventDefault(); if (valid) { setForged(null); setPrices((p) => [...p, next].slice(-5)); } }}>
        <label htmlFor="new-price">New saree price</label>
        <span className="rupee">₹<input id="new-price" inputMode="numeric" value={draft} onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 6))} /></span>
        <p className="preview-line">{valid ? <>Preview: <s>{rupees(price)}</s> → <b>{rupees(next)}</b></> : "Type a different price to see the preview."}</p>
        <Button type="submit" variant="primary" size="lg" disabled={!valid}>Apply</Button>
        <Button type="button" size="lg" onClick={() => setForged(forged === null ? price - 1000 > 0 ? price - 1000 : price + 1000 : null)}>{forged === null ? "Tamper behind its back" : "Undo the tampering"}</Button>
      </form>

      <div className={`ripple ${broken ? "is-broken" : ""}`}>
        <div className="r-web"><small>Website</small><img src="/demo/pro-saree.jpg" alt="AI-styled sample saree" /><p>Cotton Saree</p><b key={shown}>{rupees(shown)}</b></div>
        <div className="r-poster"><small>Poster</small><p>Cotton Saree</p><b key={shown}>{rupees(shown)}</b><p>Reva Chhaap</p></div>
        <div className="r-msg"><small>WhatsApp message</small><p key={shown}>Namaste! Our cotton saree is {rupees(shown)}. Reply to order.</p></div>
        {broken && <p className="r-alarm" role="status">Seal broken. A real shop in this state is hidden.</p>}
      </div>

      <div className="book" aria-live="polite">
        <p className="book-head"><span>बही · Change book</span><span>{broken ? "does not match" : "matches"}</span></p>
        <ol>
          {prices.map((entry, i) => <li key={`${i}-${entry}`}><span>{i === 0 ? "Listed at" : "Owner approved"} {rupees(entry)}</span><code>{sealed[i]?.slice(0, 16) ?? "…"}</code></li>)}
          {broken && forged !== null && <li className="bad"><span>Altered to {rupees(forged)} without approval</span><code>no matching fingerprint</code></li>}
        </ol>
        <p className="book-note">A small demonstration running in your browser with SHA-256 fingerprints. Real shops also carry an Ed25519 signature: <a href="/verify">try the real checker</a>.</p>
      </div>
    </div>
  );
}
