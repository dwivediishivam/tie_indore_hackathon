"use client";

import { FlaskConical, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { PublicHeader } from "@/components/PublicHeader";

const UNREACHABLE = "Could not reach the server to check this. Check your internet and try again.";
import { Alert, Button, Textarea } from "@/components/ui";

export default function Verify() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<{ ok: "good" | "stale" | "bad"; message: string } | null>(null);

  const load = useCallback(async (slug: string) => {
    const res = await fetch(`/api/record/${encodeURIComponent(slug)}`).catch(() => null);
    const json = await res?.json().catch(() => null);
    if (res?.ok && json) { setText(JSON.stringify(json, null, 2)); setResult(null); }
    else setResult({ ok: "bad", message: json?.error ?? UNREACHABLE });
  }, []);
  useEffect(() => {
    const slug = new URLSearchParams(location.search).get("slug");
    if (slug) void load(slug);
  }, [load]);

  async function check() {
    let parsed: unknown;
    try { parsed = JSON.parse(text); } catch { return setResult({ ok: "bad", message: "FAILED: this is not a readable record." }); }
    const res = await fetch("/api/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed) }).catch(() => null);
    const json = await res?.json().catch(() => null);
    if (!res?.ok || !json) setResult({ ok: "bad", message: json?.error ?? UNREACHABLE });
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

  const tone = { good: "success", stale: "warning", bad: "danger" } as const;
  return (
    <div className="min-h-screen bg-canvas">
      <PublicHeader links={[["/shops", "Shops"], ["/example", "Example shop"], ["/verify", "Verify a shop"]]} />
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="font-display text-4xl leading-tight">Check a signed website</h1>
        <p className="mt-2 text-muted">Paste a record, or open this page from a shop website. The public key is at <a className="underline underline-offset-2 hover:text-ink" href="/api/public-key">/api/public-key</a>.</p>
        <Textarea aria-label="Signed record JSON" className="mt-6 h-80 font-mono text-xs" value={text} onChange={(e) => { setText(e.target.value); setResult(null); }} />
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="primary" disabled={!text} onClick={check}><ShieldCheck />Verify</Button>
          <Button disabled={!text} onClick={tamper}><FlaskConical />Tamper test: raise first price by ₹1</Button>
        </div>
        {result && <Alert tone={tone[result.ok]} className="mt-4 font-semibold">{result.message}</Alert>}
      </main>
    </div>
  );
}
