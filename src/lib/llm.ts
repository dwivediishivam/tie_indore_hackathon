import { z } from "zod";
import { findClaims } from "./claims.ts";
import type { Passport } from "./schema.ts";

export const modelName = () => (process.env.LLM_API_KEY && process.env.LLM_MODEL ? process.env.LLM_MODEL : null);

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

/** One JSON reply from any OpenAI-compatible API, or null. */
export async function askModel(system: string, turns: Turn[], { maxTokens = 900, effort = "none" } = {}): Promise<unknown> {
  const { LLM_API_KEY, LLM_BASE_URL = "https://openrouter.ai/api/v1" } = process.env;
  const model = modelName();
  if (!model || !withinDailyBudget()) return null;
  try {
    const res = await fetch(`${LLM_BASE_URL}/chat/completions`, {
      method: "POST",
      signal: AbortSignal.timeout(40_000),
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${LLM_API_KEY}` },
      body: JSON.stringify({
        model,
        max_completion_tokens: maxTokens,
        response_format: { type: "json_object" },
        // OpenAI only: control reasoning spend, and do not store the request.
        ...(LLM_BASE_URL.includes("api.openai.com") ? { reasoning_effort: effort, store: false } : {}),
        messages: [{ role: "system", content: system }, ...turns.map((t) => ({ ...t, content: redact(t.content) }))],
      }),
    });
    if (!res.ok) { console.error(`Model request failed with status ${res.status}`); return null; }
    const content: string = (await res.json()).choices?.[0]?.message?.content ?? "";
    return JSON.parse(content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1));
  } catch (error) {
    console.error("Model request failed:", error instanceof Error ? error.name : "unknown");
    return null;
  }
}

const draftSchema = z.object({ options: z.array(z.string().trim().min(1).max(400)).max(3) });

/** Marketing or description wording. Drafts with unbacked claims, or prices not in the record, are dropped. */
export async function draftCopy(kind: "tagline" | "description" | "caption" | "whatsapp" | "festival", passport: Passport, productId?: string) {
  const { name, city, kind: type, description } = passport.business;
  const products = passport.products.filter((p) => !productId || p.id === productId).slice(0, 12).map(({ name, price, unit }) => ({ name, price, unit }));
  const limit = { tagline: 80, description: 220, caption: 380, whatsapp: 380, festival: 380 }[kind];
  const ask = { tagline: "taglines", description: "product descriptions", caption: "Instagram captions with 3 hashtags", whatsapp: "friendly WhatsApp broadcast messages in Hinglish", festival: "festive-season greeting posts that invite orders" }[kind];
  const reply = draftSchema.safeParse(await askModel(
    `Write 3 short ${ask} for a small Indian business as JSON {"options":[...]}, each under ${limit} characters. Use only the facts given. Never mention health benefits, organic, purity, GI tags, natural dyes, certification, approvals, rankings, guarantees, history, years, discounts or prices that are not given.`,
    [{ role: "user", content: JSON.stringify({ name, city, type, description, products }) }]));
  if (!reply.success) return { options: [], blocked: 0 };
  const prices = new Set(products.map((p) => p.price));
  const safe = reply.data.options.filter((text) => text.length <= limit && !findClaims(text).length
    && !((kind === "description" || kind === "tagline") && /₹|\brupees?\b/i.test(text))
    && !/%\s*off|\bdiscount\b|\bfree\b/i.test(text)
    && [...text.matchAll(/(?:₹|\brs\.?)\s*([\d,]+)/gi)].every((m) => prices.has(Number(m[1].replace(/,/g, "")))));
  return { options: safe, blocked: reply.data.options.length - safe.length };
}
