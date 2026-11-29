"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Buta } from "@/components/motifs";

export default function Verify() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<{ ok: "good" | "stale" | "bad"; message: string } | null>(null);

  const load = useCallback(async (slug: string) => {
    const res = await fetch(`/api/record/${encodeURIComponent(slug)}`);
    const json = await res.json();
    if (res.ok) { setText(JSON.stringify(json, null, 2)); setResult(null); }
    else setResult({ ok: "bad", message: json.error });
  }, []);
  useEffect(() => {
    const slug = new URLSearchParams(location.search).get("slug");
    if (slug) void load(slug);
  }, [load]);

  async function check() {
    let parsed: unknown;
    try { parsed = JSON.parse(text); } catch { return setResult({ ok: "bad", message: "FAILED: this is not a readable record." }); }
    const res = await fetch("/api/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed) });
    const json = await res.json();
    if (!res.ok) setResult({ ok: "bad", message: json.error });
    else if (!json.valid) setResult({ ok: "bad", message: "FAILED: this record was altered or was not signed by this platform." });
    else if (!json.current) setResult({ ok: "stale", message: `OUTDATED: the signature is genuine, but version ${json.version} is no longer current. Do not rely on its prices.` });
    else setResult({ ok: "good", message: `PASSED: unchanged and current (version ${json.version}). This does not prove the business details are true.` });
  }

  function tamper() {
    try {
      const copy = JSON.parse(text);
      copy.record.products[0].price = copy.record.products[0].price + 1;
      setText(JSON.stringify(copy, null, 2));
      setResult(null);
    } catch { setResult({ ok: "bad", message: "Load a record first." }); }
  }

  const tone = { good: "bg-green-100 text-green-900", stale: "bg-amber-100 text-amber-900", bad: "bg-red-100 text-red-900" };
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/" className="inline-flex items-center gap-2 font-display text-lg font-semibold"><Buta className="size-5 text-brand" />Vyapar <span className="text-brand">Setu</span></Link>
      <h1 className="mt-6 font-display text-3xl font-semibold">Check a signed website</h1>
      <p className="mt-1 text-sm text-muted">Paste a record, or open this page from a shop website. The public key is at <a className="underline" href="/api/public-key">/api/public-key</a>.</p>
      <textarea aria-label="Signed record JSON" className="field mt-4 h-80 font-mono text-xs" value={text} onChange={(e) => { setText(e.target.value); setResult(null); }} />
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="btn" disabled={!text} onClick={check}>Verify</button>
        <button className="btn-quiet" disabled={!text} onClick={tamper}>Tamper test: raise first price by ₹1</button>
      </div>
      {result && <p role="status" className={`mt-4 rounded-xl p-4 text-sm font-semibold ${tone[result.ok]}`}>{result.message}</p>}
    </main>
  );
}
