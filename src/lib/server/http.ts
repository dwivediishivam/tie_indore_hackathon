import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ActionError } from "../actions.ts";
import { sessionSecret } from "./keys.ts";

const COOKIE = "setu_session";
const mac = (id: string) => createHmac("sha256", sessionSecret()).update(id).digest("base64url");

/** A token is the workspace id plus our MAC of it. It is both the cookie value and the recovery key. */
export const tokenFor = (id: string) => `${id}.${mac(id)}`;
export function idFromToken(token: string): string | null {
  const [id, signature, extra] = token.split(".");
  if (!id || !signature || extra !== undefined) return null;
  const a = Buffer.from(signature), b = Buffer.from(mac(id));
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}

/** Private per-browser workspace: the owner id only ever comes from this signed cookie. */
export const ownerId = async () => idFromToken((await cookies()).get(COOKIE)?.value ?? "");

export async function setSession(id: string) {
  (await cookies()).set(COOKIE, tokenFor(id), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30,
  });
}
export const endSession = async () => (await cookies()).delete(COOKIE);

export async function startSession(): Promise<string> {
  const id = randomUUID();
  await setSession(id);
  return id;
}

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

export async function requireOwner() {
  const id = await ownerId();
  if (!id) throw new HttpError(401, "Your session has ended. Reload the page.");
  return id;
}

/** JSON only, same origin, bounded size. */
export async function body<T>(request: Request, schema: z.ZodType<T>, maxBytes = 20_000): Promise<T> {
  const h = await headers();
  const origin = h.get("origin");
  if (origin && new URL(origin).host !== (h.get("x-forwarded-host") ?? h.get("host"))) throw new HttpError(403, "Cross-site request blocked.");
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new HttpError(415, NOT_UNDERSTOOD);
  const text = await request.text();
  if (Buffer.byteLength(text) > maxBytes) throw new HttpError(413, "That is too large.");
  let json: unknown;
  try { json = JSON.parse(text); } catch { throw new HttpError(400, NOT_UNDERSTOOD); }
  const result = schema.safeParse(json);
  if (!result.success) throw new HttpError(400, plainMessage(result.error.issues[0]?.message));
  return result.data;
}

export async function handle(fn: () => Promise<unknown>) {
  try {
    return NextResponse.json(await fn(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status });
    if (error instanceof ActionError) return NextResponse.json({ error: error.message }, { status: 409 });
    console.error(error);
    return NextResponse.json({ error: "Something went wrong on our side, so nothing changed. Please try again." }, { status: 500 });
  }
}

const hits = new Map<string, number[]>();
/** Best-effort, per server instance. A shared limiter is needed before a public pilot. */
export function rateLimit(key: string, perMinute: number) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= perMinute) throw new HttpError(429, "Too many requests. Wait a minute.");
  hits.set(key, [...recent, now]);
}

const NOT_UNDERSTOOD = "That request was not understood, so nothing changed. Reload the page and try again.";

/** Validation messages written for people pass through; zod's own wording ("Invalid input: expected …") never reaches an owner. */
function plainMessage(message?: string): string {
  if (!message || /^(Invalid|Expected|Unrecognized|Required)\b/.test(message)) return NOT_UNDERSTOOD;
  if (/^Too big\b/.test(message)) return "That is too long. Shorten it and try again.";
  if (/^Too small\b/.test(message)) return "That is too short or too small. Check it and try again.";
  return message;
}
