import "server-only";
import { generateKeyPairSync, randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { loadPrivateKey } from "../signing.ts";

interface Secrets { SESSION_SECRET: string; SIGNING_PRIVATE_KEY: string }
let cached: Secrets | null = null;

/** Hosted deployments must set secrets. Local runs get random ones; there is never a shared default. */
function secrets(): Secrets {
  if (cached) return cached;
  const { SESSION_SECRET, SIGNING_PRIVATE_KEY } = process.env;
  if (SESSION_SECRET && SIGNING_PRIVATE_KEY) return (cached = { SESSION_SECRET, SIGNING_PRIVATE_KEY });
  if (process.env.VERCEL) throw new Error("Set SESSION_SECRET and SIGNING_PRIVATE_KEY (see scripts/gen-key.mjs).");
  const dir = path.join(process.cwd(), ".data");
  const file = path.join(dir, "keys.json");
  mkdirSync(dir, { recursive: true });
  try {
    writeFileSync(file, JSON.stringify({
      SESSION_SECRET: randomBytes(32).toString("hex"),
      SIGNING_PRIVATE_KEY: generateKeyPairSync("ed25519").privateKey.export({ type: "pkcs8", format: "der" }).toString("base64"),
    }), { flag: "wx", mode: 0o600 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  }
  return (cached = JSON.parse(readFileSync(file, "utf8")) as Secrets);
}

export const sessionSecret = () => secrets().SESSION_SECRET;
export const signingKey = () => loadPrivateKey(secrets().SIGNING_PRIVATE_KEY);
