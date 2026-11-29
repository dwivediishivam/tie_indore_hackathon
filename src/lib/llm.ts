import { z } from "zod";
import { findClaims } from "./claims.ts";
import { commandSchema, type Command, type Passport } from "./schema.ts";

export const modelName = () => (process.env.LLM_API_KEY && process.env.LLM_MODEL ? process.env.LLM_MODEL : null);

/** Phone numbers, licence numbers, tax IDs, UPI IDs and emails never need to leave the server. */
export const redact = (text: string) => text
  .replace(/[\w.+-]+@[\w.-]+/g, "[id]")
  .replace(/\b\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]\b/gi, "[gstin]")
  .replace(/(?<![\da-f-])\d{8,}(?![\da-f-])/g, "[number]");

/** A drafted price must be a number the owner actually typed. */
export function groundedInMessage(command: Command, message: string): boolean {
  if (command.type !== "set_price" && command.type !== "add_product") return true;
  const western = message.replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)));
  return [...western.matchAll(/\d[\d,]*(?:\.\d+)?/g)].some((m) => Number(m[0].replace(/,/g, "")) === command.price);
}

let day = "";
let calls = 0;
/** Cost guard for a public demo. Per server instance, so also set a spending limit with the provider. */
export function withinDailyBudget(today = new Date().toISOString().slice(0, 10)): boolean {
  if (today !== day) { day = today; calls = 0; }
  return ++calls <= Number(process.env.LLM_DAILY_LIMIT || 300);
}

/** One JSON reply from any OpenAI-compatible API, or null. */
async function askModel(system: string, user: string): Promise<unknown> {
  const { LLM_API_KEY, LLM_BASE_URL = "https://openrouter.ai/api/v1" } = process.env;
  const model = modelName();
  if (!model || !withinDailyBudget()) return null;
  try {
    const res = await fetch(`${LLM_BASE_URL}/chat/completions`, {
      method: "POST",
      signal: AbortSignal.timeout(20_000),
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${LLM_API_KEY}` },
      body: JSON.stringify({
        model,
        max_completion_tokens: 900,
        response_format: { type: "json_object" },
        // OpenAI only: no reasoning tokens (cheapest), and do not store the request.
        ...(LLM_BASE_URL.includes("api.openai.com") ? { reasoning_effort: "none", store: false } : {}),
        messages: [{ role: "system", content: system }, { role: "user", content: redact(user) }],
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
export async function draftCopy(kind: "tagline" | "description" | "caption", passport: Passport, productId?: string) {
  const { name, city, kind: type } = passport.business;
  const products = passport.products.filter((p) => !productId || p.id === productId).map(({ name, price, unit }) => ({ name, price, unit }));
  const limit = { tagline: 80, description: 180, caption: 380 }[kind];
  const reply = draftSchema.safeParse(await askModel(
    `Write 3 short ${kind} options for a small Indian business as JSON {"options":[...]}, each under ${limit} characters. Use only the facts given. Never mention health benefits, organic, purity, certification, approvals, rankings, guarantees, ingredients, discounts or prices that are not given.`,
    JSON.stringify({ name, city, type, products })));
  if (!reply.success) return { options: [], blocked: 0 };
  const prices = new Set(products.map((p) => p.price));
  const safe = reply.data.options.filter((text) => text.length <= limit && !findClaims(text).length
    && !/%\s*off|\bdiscount\b|\bfree\b/i.test(text)
    && [...text.matchAll(/(?:₹|\brs\.?)\s*([\d,]+)/gi)].every((m) => prices.has(Number(m[1].replace(/,/g, "")))));
  return { options: safe, blocked: reply.data.options.length - safe.length };
}

/** Optional fallback. The model only drafts commands: they are schema-checked and still need owner approval. */
export async function interpretWithModel(message: string, passport: Passport): Promise<Command[]> {
  if (!modelName()) return [];
  const catalogue = passport.products.map(({ id, name, price, unit }) => ({ id, name, price, unit }));
  const system = `Convert a small business owner's message (English, Hindi or Hinglish) into JSON {"commands":[...]}.
Allowed commands: {"type":"set_business","fields":{...}} with optional name, description, tagline, address, hours, deliveryArea, theme ("red"|"saffron"|"green"|"blue"), city, state, kind ("food_manufacturer"|"other_goods");
{"type":"add_product","name","price","unit"}; {"type":"set_price","productId","price"}; {"type":"set_stock","productId","inStock"}; {"type":"set_description","productId","description"}; {"type":"remove_product","productId"}.
Return {"commands":[]} for questions, negations ("do not", "mat"), future or hypothetical plans, things a customer said, and anything that is not a clear instruction to change the record now. For a product not in the catalogue do not guess an id. If more than one product could be meant, return no commands.
Use only facts stated in the message. Never invent prices, licences, certifications or claims. If unsure, return {"commands":[]}.
Catalogue: ${JSON.stringify(catalogue)}`;
  const reply = z.object({ commands: commandSchema.array().max(8) }).safeParse(await askModel(system, message));
  if (!reply.success) return [];
  // Identity, payment and licence fields must be typed by the owner, never drafted by a model.
  const protectedKeys = ["whatsapp", "upiId", "fssaiNumber", "gstin", "ownerName", "turnoverRupees", "paymentLink"];
  // One doubtful command discards the whole draft, so the owner never approves half a misreading.
  if (!reply.data.commands.every((c) => groundedInMessage(c, message))) return [];
  return reply.data.commands.filter((c) => c.type !== "publish" && c.type !== "set_photo" && c.type !== "set_banner"
    && !(c.type === "set_business" && Object.keys(c.fields).some((k) => protectedKeys.includes(k))));
}

/** Fixed styles only: the owner cannot type a prompt, so no text, person or product can be requested. */
export const BANNER_STYLES = {
  festive: "marigold garlands and warm festive light",
  rangoli: "soft rangoli patterns around the edges",
  spices: "an abstract pattern in warm spice colours",
  monsoon: "fresh green leaves and gentle monsoon tones",
} as const;
export type BannerStyle = keyof typeof BANNER_STYLES;

/** Image generation uses OpenAI's own endpoint, so it is only on when that is the configured provider. */
export const imageModelName = () => (process.env.LLM_API_KEY && process.env.LLM_BASE_URL?.includes("api.openai.com")
  ? process.env.LLM_IMAGE_MODEL || "gpt-image-2.6-flare" : null);

let imageDay = "";
let images = 0;
/** Images cost far more than chat, so they have their own small cap. Per server instance. */
export function withinImageBudget(today = new Date().toISOString().slice(0, 10)): boolean {
  if (today !== imageDay) { imageDay = today; images = 0; }
  return ++images <= Number(process.env.LLM_IMAGE_DAILY_LIMIT || 25);
}

export async function generateBanner(style: BannerStyle): Promise<string | null> {
  const model = imageModelName();
  if (!model) return null;
  try {
    const res = await fetch(`${process.env.LLM_BASE_URL}/images/generations`, {
      method: "POST",
      signal: AbortSignal.timeout(55_000),
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.LLM_API_KEY}` },
      body: JSON.stringify({
        model, n: 1, size: "1536x1024", quality: "low", output_format: "jpeg", output_compression: 70,
        prompt: `A wide decorative background illustration for a small Indian shop's website banner. Style: ${BANNER_STYLES[style]}. Flat, calm, with open space. No text, no letters, no numbers, no logos, no people, no food, no packaged products.`,
      }),
    });
    if (!res.ok) { console.error(`Image request failed with status ${res.status}`); return null; }
    const data: string | undefined = (await res.json()).data?.[0]?.b64_json;
    return data ? `data:image/jpeg;base64,${data}` : null;
  } catch (error) {
    console.error("Image request failed:", error instanceof Error ? error.name : "unknown");
    return null;
  }
}
