import { createPrivateKey, createPublicKey, sign, verify, type KeyObject } from "node:crypto";
import { canonical } from "./canonical.ts";
import type { PublicRecord, SignedRecord } from "./schema.ts";

export function signRecord(record: PublicRecord, key: KeyObject): SignedRecord {
  return { record, algorithm: "Ed25519", signature: sign(null, Buffer.from(canonical(record)), key).toString("base64") };
}

/** Always verifies against the platform's own key, never a key supplied alongside the record. */
export function verifyRecord(input: unknown, publicKey: KeyObject): boolean {
  const signed = input as Partial<SignedRecord> | null;
  if (!signed?.record || typeof signed.signature !== "string") return false;
  try {
    return verify(null, Buffer.from(canonical(signed.record)), publicKey, Buffer.from(signed.signature, "base64"));
  } catch {
    return false;
  }
}

export const loadPrivateKey = (base64: string) =>
  createPrivateKey({ key: Buffer.from(base64, "base64"), format: "der", type: "pkcs8" });

export const publicKeyOf = (key: KeyObject) => createPublicKey(key);
