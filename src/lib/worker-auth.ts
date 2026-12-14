import { createHmac, timingSafeEqual } from "node:crypto";

/** Requests older or newer than this many seconds are rejected. */
export const MAX_SKEW_SEC = 300;

type HeaderBag = Headers | Record<string, string | string[] | undefined>;

/** Headers for a request between Vercel and the laptop worker; `body` must be the exact bytes sent. */
export function sign(body: string, secret: string, nowSec: number): { "x-setu-ts": string; "x-setu-sig": string } {
  const ts = String(Math.floor(nowSec));
  return { "x-setu-ts": ts, "x-setu-sig": mac(secret, ts, body) };
}

/** Accepts fetch `Headers` or Node's lower-cased `IncomingHttpHeaders`. */
export function verify(body: string, headers: HeaderBag, secret: string, nowSec: number): boolean {
  const ts = read(headers, "x-setu-ts");
  const sig = read(headers, "x-setu-sig");
  if (!secret || !ts || !sig || !/^\d{1,12}$/.test(ts) || !/^[0-9a-f]{64}$/.test(sig)) return false;
  if (Math.abs(nowSec - Number(ts)) > MAX_SKEW_SEC) return false;
  return timingSafeEqual(Buffer.from(sig, "hex"), Buffer.from(mac(secret, ts, body), "hex"));
}

/** The owner's own workspaces (CLAUDE_CODE_WORKSPACES): only they reach the laptop's Claude plan and the real Amazon account. */
export const ownerWorkspaces = (env: Record<string, string | undefined> = process.env) =>
  env.CLAUDE_CODE_WORKSPACES?.split(",").map((id) => id.trim()).filter(Boolean) ?? [];

const mac = (secret: string, ts: string, body: string) => createHmac("sha256", secret).update(`${ts}.${body}`).digest("hex");

function read(headers: HeaderBag, name: string): string | null {
  const value = headers instanceof Headers ? headers.get(name) : headers[name];
  return typeof value === "string" ? value : null;
}
