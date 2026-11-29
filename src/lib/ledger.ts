import { createHash } from "node:crypto";
import { canonical } from "./canonical.ts";
import type { LedgerEntry } from "./schema.ts";

const GENESIS = "0".repeat(64);
const digest = (entry: Omit<LedgerEntry, "hash">) => createHash("sha256").update(canonical(entry)).digest("hex");

export function appendEntry(ledger: LedgerEntry[], source: LedgerEntry["source"], commands: unknown[], at: string): LedgerEntry[] {
  const body = { seq: ledger.length + 1, at, actor: "owner" as const, source, commands, prevHash: ledger.at(-1)?.hash ?? GENESIS };
  return [...ledger, { ...body, hash: digest(body) }];
}

/** Returns the sequence number of the first broken entry, or null when the chain is intact. */
export function findBreak(ledger: LedgerEntry[]): number | null {
  let prev = GENESIS;
  for (const [i, entry] of ledger.entries()) {
    const { hash, ...body } = entry;
    if (entry.seq !== i + 1 || entry.prevHash !== prev || digest(body) !== hash) return i + 1;
    prev = hash;
  }
  return null;
}
