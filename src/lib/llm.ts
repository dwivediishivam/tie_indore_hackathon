import { z } from "zod";
import { findClaims } from "./claims.ts";
import type { Passport } from "./schema.ts";
import { ownerWorkspaces, sign } from "./worker-auth.ts";

/** The model Claude Code runs on the laptop worker (worker/chat.ts). */
export const CLAUDE_CODE_MODEL = "claude-opus-5-5";

/** Claude Code on the team laptop for the workspaces it serves, otherwise any OpenAI-compatible API. */
export const modelName = (workspaceId?: string) => (claudeCode(workspaceId) ? `${CLAUDE_CODE_MODEL} via Claude Code`
  : process.env.LLM_API_KEY && process.env.LLM_MODEL ? process.env.LLM_MODEL : null);

/** Phone numbers, licence numbers, tax IDs, UPI IDs and emails never need to leave the server. */
export const redact = (text: string) => text
  .replace(/[\w.+-]+@[\w.-]+/g, "[id]")
  .replace(/\b\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]\b/gi, "[gstin]")
  .replace(/(?<![\da-f-])\d{8,}(?![\da-f-])/g, "[number]");

let day = "";
let calls = 0;
/** Cost guard for a public demo. Per server instance, so also set a spending limit with the provider. */
export function withinDailyBudget(today = new Date().toISOString().slice(0, 10)): boolean {
  if (today !== day) { day = today; calls = 0; }
  return ++calls <= Number(process.env.LLM_DAILY_LIMIT || 300);
}

export interface Turn { role: "user" | "assistant"; content: string }
/** A photo the owner attached, as base64, for models that can see images. */
export interface Photo { mediaType: string; data: string }

/** One JSON reply, or null. Private numbers are masked before any text leaves the server. */
export async function askModel(system: string, turns: Turn[], { maxTokens = 900, effort = "none", workspaceId = "", photos = [] as Photo[] } = {}): Promise<unknown> {
  const model = modelName(workspaceId);
  if (!model || !withinDailyBudget()) return null;
  const masked = turns.map((t) => ({ ...t, content: redact(t.content) }));
  const parse = (content: string | null) => (content === null ? null : JSON.parse(content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1)));
  try {
    // Only the Claude Code worker is sent the photos themselves; other models see the list of attached paths in the prompt.
    if (!claudeCode(workspaceId)) return parse(await viaOpenAI(model, system, masked, maxTokens, effort));
    const started = Date.now();
    const reply = await viaClaudeCode(system, masked, workspaceId, photos).catch((error) => { console.error(`Claude Code request failed after ${Date.now() - started} ms:`, errorName(error)); return null; });
    if (reply !== null) return parse(reply);
    // The laptop is unreachable or busy: answer with the hosted model rather than not at all.
    const fallback = process.env.LLM_API_KEY && process.env.LLM_MODEL;
    return fallback ? parse(await viaOpenAI(fallback, system, masked, maxTokens, effort)) : null;
  } catch (error) {
    console.error("Model request failed:", errorName(error));
    return null;
  }
}

/** A long plain-text reply, such as a whole web page; not parsed as JSON. Claude Code may take up to four minutes. */
export async function askPage(system: string, prompt: string, workspaceId: string): Promise<string | null> {
  const model = modelName(workspaceId);
  if (!model || !withinDailyBudget()) return null;
  const turns: Turn[] = [{ role: "user", content: prompt }];
  try {
    return claudeCode(workspaceId) ? await viaClaudeCode(system, turns, workspaceId, [], true) : await viaOpenAI(model, system, turns, 32_000, "low", false);
  } catch (error) {
    console.error("Page request failed:", error instanceof Error ? error.name : "unknown");
    return null;
  }
}

export const LANGUAGE_NAMES = ["english", "hindi", "hinglish"] as const;
export type Language = (typeof LANGUAGE_NAMES)[number];
const LANGUAGES: Record<Language, string> = {
  english: "Write in simple, warm English.",
  hindi: "Write in Hindi, in Devanagari script; keep product and brand names as they are.",
  hinglish: "Write in Hinglish: Hindi in Roman letters, mixed naturally with English.",
};

const draftSchema = z.object({ options: z.array(z.string().trim().min(1).max(400)).max(3) });

/** Marketing or description wording. Drafts with unbacked claims, or prices not in the record, are dropped. */
export async function draftCopy(kind: "tagline" | "description" | "caption" | "whatsapp" | "festival", passport: Passport, productId?: string, workspaceId?: string, language: Language = "hinglish") {
  const { name, city, kind: type, description } = passport.business;
  const products = passport.products.filter((p) => !productId || p.id === productId).slice(0, 12).map(({ name, price, unit }) => ({ name, price, unit }));
  const limit = { tagline: 80, description: 220, caption: 380, whatsapp: 380, festival: 380 }[kind];
  const ask = { tagline: "taglines", description: "product descriptions", caption: "Instagram captions with 3 hashtags", whatsapp: "friendly WhatsApp broadcast messages", festival: "festive-season greeting posts that invite orders" }[kind];
  const reply = draftSchema.safeParse(await askModel(
    `Write 3 short ${ask} for a small Indian business as JSON {"options":[...]}, each under ${limit} characters. ${LANGUAGES[language]} Use only the facts given. Never mention health benefits, organic, purity, GI tags, natural dyes, certification, approvals, rankings, guarantees, history, years, discounts or prices that are not given.`,
    [{ role: "user", content: JSON.stringify({ name, city, type, description, products }) }], { workspaceId }));
  if (!reply.success) return { options: [], blocked: 0 };
  const prices = new Set(products.map((p) => p.price));
  const safe = reply.data.options.filter((text) => text.length <= limit && !findClaims(text).length
    && !((kind === "description" || kind === "tagline") && /₹|\brupees?\b|रुपय/i.test(text))
    && !/%\s*off|\bdiscount\b|\bfree\b|छूट|मुफ़?्त/i.test(text)
    && [...text.matchAll(/(?:₹|\brs\.?)\s*([\d,]+)/gi)].every((m) => prices.has(Number(m[1].replace(/,/g, "")))));
  return { options: safe, blocked: reply.data.options.length - safe.length };
}

/** CLAUDE_CODE_WORKSPACES limits Claude Code to the listed workspaces; unset, every workspace uses it. */
function claudeCode(workspaceId?: string) {
  const only = ownerWorkspaces();
  return Boolean(process.env.WORKER_URL && process.env.WORKER_SECRET && (!only.length || (workspaceId && only.includes(workspaceId))));
}

async function viaClaudeCode(system: string, turns: Turn[], workspace: string, photos: Photo[], long = false): Promise<string | null> {
  const body = JSON.stringify({ system, turns, workspace, photos, long });
  const send = () => fetch(`${process.env.WORKER_URL!.replace(/\/+$/, "")}/chat`, {
    method: "POST", body, signal: AbortSignal.timeout(long ? 260_000 : 50_000),
    // Signed afresh on each try, since the signature carries the time.
    headers: { "content-type": "application/json", ...sign(body, process.env.WORKER_SECRET!, Date.now() / 1000) },
  });
  // A dropped connection through the tunnel (TypeError) is tried once more; a slow or refused answer is not.
  const res = await send().catch(async (error) => {
    if (!(error instanceof TypeError)) throw error;
    await new Promise((resolve) => setTimeout(resolve, 800));
    return send();
  });
  if (!res.ok) { console.error(`Claude Code worker failed with status ${res.status}`); return null; }
  return ((await res.json()) as { text?: string }).text ?? null;
}

async function viaOpenAI(model: string, system: string, turns: Turn[], maxTokens: number, effort: string, json = true): Promise<string | null> {
  const { LLM_API_KEY, LLM_BASE_URL = "https://openrouter.ai/api/v1" } = process.env;
  const res = await fetch(`${LLM_BASE_URL}/chat/completions`, {
    method: "POST",
    signal: AbortSignal.timeout(json ? 40_000 : 200_000),
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${LLM_API_KEY}` },
    body: JSON.stringify({
      model,
      max_completion_tokens: maxTokens,
      ...(json ? { response_format: { type: "json_object" } } : {}),
      // OpenAI only: control reasoning spend, and do not store the request.
      ...(LLM_BASE_URL.includes("api.openai.com") ? { reasoning_effort: effort, store: false } : {}),
      messages: [{ role: "system", content: system }, ...turns],
    }),
  });
  if (!res.ok) { console.error(`Model request failed with status ${res.status}`); return null; }
  return (await res.json()).choices?.[0]?.message?.content ?? "";
}

/** The error's name and network cause only: messages can echo request headers, which carry keys. */
function errorName(error: unknown): string {
  if (!(error instanceof Error)) return "unknown";
  const cause = (error.cause as { code?: string } | undefined)?.code;
  return cause ? `${error.name} (${cause})` : error.name;
}
