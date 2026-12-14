import { z } from "zod";
import { findClaims, textsOf } from "./claims.ts";
import { interpret, parseBusiness } from "./interpreter.ts";
import { askModel, modelName, type Photo, type Turn } from "./llm.ts";
import { missingForPublish } from "./actions.ts";
import type { DodoPayment } from "./dodo.ts";
import { salesStats } from "./insights.ts";
import { businessSchema, commandSchema, type ChatMessage, type Command, type Order, type Passport } from "./schema.ts";

export interface AgentReply {
  reply: string;
  commands: Command[];
  suggestions: string[];
  action?: ChatMessage["action"];
  /** True when the language model wrote the draft, so the owner is told to check it. */
  usedModel: boolean;
  artifact?: { title: string; html: string };
  /** A brief for a whole new website design, which runs in the background. */
  design?: string;
  /** Order bookkeeping the owner asked for; it applies at once, outside the website preview. */
  orderUpdates?: OrderUpdate[];
}

/** What the chat knows beyond the shop record: photos attached to this message and recent orders. */
export interface ChatContext { photos?: (Photo & { path: string })[]; orders?: Order[]; payments?: DodoPayment[] }
export type OrderUpdate = z.infer<typeof orderUpdateSchema>;

/** Identity, payment and licence details are read from the owner's own words, never written by a model. */
export const PROTECTED = ["whatsapp", "upiId", "fssaiNumber", "gstin", "ownerName", "turnoverRupees", "paymentLink"] as const;
const AI_COMMANDS = ["set_business", "add_product", "set_price", "set_stock", "set_description", "set_category", "remove_product", "set_hidden", "set_faq", "set_photo", "set_banner", "set_gallery", "publish"];
const ACTIONS = ["photos", "banner", "website", "publish", "share", "products", "orders", "connectors", "data"] as const;
const orderUpdateSchema = z.strictObject({ type: z.literal("set_order"), orderId: z.string(), status: z.enum(["new", "accepted", "fulfilled", "cancelled"]).optional(), paid: z.boolean().optional() });
const SITE_TEXT = ["headline", "story", "announcement", "description", "tagline", "hours", "deliveryArea", "address"] as const;

const westernDigits = (text: string) => text.replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)));
const numbersIn = (text: string) => [...westernDigits(text).matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((m) => Number(m[0].replace(/,/g, "")));

/** A drafted price must be a number the owner actually typed. */
export function groundedInMessage(command: Command, ownerText: string): boolean {
  if (command.type !== "set_price" && command.type !== "add_product") return true;
  return numbersIn(ownerText).includes(command.price);
}

const MONEY = /₹|\brs\.?\s*\d|\brupees?\b|रुपय|रुपए/i;
/** Written copy must not repeat prices: it would go out of date the next time a price changes. */
export const withoutPrices = (text: string) => (MONEY.test(text) ? text.split(/(?<=[.!?।])\s+/).filter((s) => !MONEY.test(s)).join(" ").trim() : text);

/** Website writing may not add history or figures the owner never gave. */
export function inventsFacts(text: string, ownerText: string, prices: number[]): boolean {
  const known = new Set([...numbersIn(ownerText), ...prices]);
  if (numbersIn(text).some((n) => !known.has(n))) return true;
  const history = /\bsince\b|\bestablished\b|\bgenerations?\b|\bdecades?\b|\bcentur(?:y|ies)\b|\bfamily[\s-]*run\b|\baward\w*|पीढ़ी|सदियों/i;
  return history.test(text) && !history.test(ownerText);
}

export const isQuestion = (message: string) =>
  /[?？]\s*$|^(kya|what|should|shall|is|are|how|when|why|क्या)(\s|$)|\b(kal|tomorrow|next week|later|badlenge|karenge)\b/i.test(message.trim());
const isNegation = (message: string) => /\b(don['’]?t|do not|never|mat)\b/i.test(message) || /(^|\s)(मत|नहीं बदल)/.test(message);
const asksToPublish = (message: string) => /\b(publish|live|launch|online kar|website bana|site bana|go ahead)\w*|पब्लिश|लाइव/i.test(message);

const KEYS: Record<string, string[]> = {
  add_product: ["name", "price", "unit", "description", "category"], set_price: ["productId", "price"], set_stock: ["productId", "inStock"],
  set_description: ["productId", "description"], set_category: ["productId", "category"], remove_product: ["productId"], set_hidden: ["productId", "hidden"], set_faq: ["faq"], publish: [],
  set_photo: ["productId", "photo"], set_banner: ["banner"], set_gallery: ["gallery"],
};
const BUSINESS_KEYS = Object.keys(businessSchema.shape);

/** Repairs the harmless shape mistakes models make, so one stray key does not lose a whole change. */
function tidy(raw: unknown): Record<string, any>[] {
  if (!raw || typeof raw !== "object") return [];
  const input = structuredClone(raw) as Record<string, any>;
  const type = String(input.type ?? "");
  if (type === "set_business") {
    const source: Record<string, any> = input.fields && typeof input.fields === "object" ? input.fields : input;
    const faq = source.faq ?? input.faq;
    const fields = Object.fromEntries(Object.entries(source).filter(([k, v]) =>
      BUSINESS_KEYS.includes(k) && !(PROTECTED as readonly string[]).includes(k) && v !== null && v !== "")
      .map(([k, v]) => [k, (SITE_TEXT as readonly string[]).includes(k) && typeof v === "string" ? withoutPrices(v) : v]).filter(([, v]) => v !== ""));
    return [...(Object.keys(fields).length ? [{ type, fields }] : []), ...(Array.isArray(faq) ? tidy({ type: "set_faq", faq }) : [])];
  }
  if (!KEYS[type]) return [];
  const source = { ...(input.fields ?? {}), ...input };
  const out: Record<string, any> = { type };
  for (const key of KEYS[type]) if (source[key] !== null && source[key] !== undefined && source[key] !== "") out[key] = source[key];
  if (typeof out.price === "string") out.price = Number(out.price.replace(/[₹,\s]/g, ""));
  if (type === "add_product") out.unit ??= "piece";
  if (type === "set_faq" && Array.isArray(out.faq)) out.faq = out.faq.slice(0, 8).map((f: any) => ({ q: f?.q ?? f?.question, a: withoutPrices(String(f?.a ?? f?.answer ?? "")) })).filter((f: any) => f.q && f.a);
  for (const key of ["description"]) if (typeof out[key] === "string") out[key] = withoutPrices(out[key]) || undefined;
  if (out.description === undefined) delete out.description;
  return [out];
}

/** Turns whatever the model returned into commands we are willing to show the owner. */
export function screen(raw: unknown[], message: string, ownerText: string, passport: Passport): { commands: Command[]; notes: string[] } {
  const notes: string[] = [];
  const commands: Command[] = [];
  const prices = passport.products.map((p) => p.price);
  const risky = isQuestion(message) || isNegation(message);
  for (const item of raw.slice(0, 40).flatMap(tidy)) {
    const type = item.type;
    if (!AI_COMMANDS.includes(type)) continue;
    const parsed = commandSchema.safeParse(item);
    if (!parsed.success) {
      // Say so, otherwise the reply could promise a change that is not in the preview.
      notes.push("One change could not be prepared. Check the preview, and tell me again if something is missing.");
      continue;
    }
    const command = parsed.data;
    if (command.type === "publish" && !asksToPublish(message)) continue;
    if (risky && ["set_price", "set_stock", "set_hidden", "remove_product", "publish"].includes(command.type)) continue;
    if (!groundedInMessage(command, ownerText)) { notes.push("I left out a price you had not told me."); continue; }

    // Drop only the sentence that overreaches, keeping the rest of the draft.
    const bad = (text: string) => (findClaims(text).length ? "claim" : inventsFacts(text, ownerText, prices) ? "fact" : null);
    if (command.type === "set_business") {
      for (const key of SITE_TEXT) {
        const value = command.fields[key];
        if (value && bad(value)) { delete command.fields[key]; notes.push(`I left out the ${key === "deliveryArea" ? "delivery area" : key} because it said something I cannot back up.`); }
      }
      if (!Object.keys(command.fields).length) continue;
    } else if (command.type === "set_faq") {
      const kept = command.faq.filter((f) => !bad(`${f.q} ${f.a}`));
      if (kept.length < command.faq.length) notes.push("I removed an answer that said something I cannot back up.");
      if (!kept.length) continue;
      command.faq = kept;
    } else if (command.type === "add_product") {
      if (command.description && bad(command.description)) delete command.description;
      if (findClaims(textsOf(command).join(" ")).length) { notes.push(`I did not add "${command.name}" because the name makes an unproven claim.`); continue; }
    } else if (textsOf(command).some(bad)) { notes.push("I left out wording I cannot back up."); continue; }
    commands.push(command);
  }
  return { commands, notes: [...new Set(notes)] };
}

const SIMPLE = ["set_price", "set_stock", "set_name", "list_on_amazon", "remove_product", "publish"];
const NOTHING_PREPARED = "I have not prepared any change yet.";
const SAFE_REPLY = "I have prepared that change. Check the preview and apply it if it looks right.";

function systemPrompt(passport: Passport, published: boolean, { photos = [], orders = [], payments = [] }: ChatContext) {
  const b = passport.business;
  const state = {
    business: Object.fromEntries(Object.entries(b).filter(([k]) => !(PROTECTED as readonly string[]).includes(k))),
    alreadyCaptured: { whatsapp: Boolean(b.whatsapp), upi: Boolean(b.upiId), ownerName: Boolean(b.ownerName) },
    products: passport.products.map((p) => ({ id: p.id, name: p.name, price: p.price, unit: p.unit, inStock: p.inStock, category: p.category, hasPhoto: Boolean(p.photo), hasDescription: Boolean(p.description) })),
    hasCoverPicture: Boolean(passport.banner), hasDesignedWebsite: Boolean(passport.page), faqCount: passport.faq?.length ?? 0,
    missingBeforePublish: missingForPublish(passport), websiteIsLive: published,
    cover: passport.banner ?? null, gallery: passport.gallery ?? [],
    attachedPhotos: photos.map((p, i) => ({ photo: i + 1, path: p.path })),
    recentOrders: orders.slice(0, 10).map((o) => ({ id: o.id, at: o.at.slice(0, 16), items: o.items.map((i) => `${i.qty} × ${i.name}`).join(", "), total: o.total, status: o.status, paid: o.paid, ...(o.method === "dodo" ? { online: true } : {}) })),
    salesStats: salesStats(orders),
    dodoPayments: payments.slice(0, 30).map((p) => ({ id: p.id, order: p.order, status: p.status, amount: p.amount, at: p.at.slice(0, 16), method: p.method, refund: p.refund, dispute: p.dispute })),
  };
  return `You are Setu, a warm, sharp assistant who builds a small Indian business's online shop through conversation.
Reply ONLY as JSON: {"reply": string, "commands": [], "suggestions": [], "action": null, "artifact": null, "design": null}.

HOW TO TALK
- Match the owner's language (English, Hindi or Hinglish) in "reply". Short, friendly, plain words. At most 70 words. No markdown.
- Website text you write (headline, tagline, description, story, product descriptions, questions and answers) is in English, unless the owner asks for another language.
- Move the shop forward: say what you prepared, then ask ONE next question. Order when things are missing: business name, what they sell, town or city, WhatsApp number, products with price and pack or size, product photos, website words, design and colour, publish.
- "suggestions": up to 3 very short replies the owner might tap next, written as the owner would say them. Never put invented prices, names or numbers in suggestions.
- "action": null, or one of "photos" (upload more photos), "banner" (make an AI cover picture), "website" (design and words), "publish", "share" (posters, messages, printouts), "products" (products and studio photos), "orders" (orders, UPI and payment link), "connectors" (marketplaces and other services), "data" (recovery key, download, delete). Do everything you can in chat; use an action only when the owner must see or do something on that screen. An action shows the owner a button to open the screen, so do not say you opened it.

PHOTOS
- "attachedPhotos" are the photos sent with this message, shown to you in the same order. Put each photo that shows a product on that product with set_photo. A wide shot of the shop, workshop or several products can become the cover (set_banner) when there is no cover or the owner asks; other extra pictures go in the gallery. If you cannot see a photo or cannot tell which product it shows, ask. Say what you placed where.

ORDERS
- Answer questions about orders and sales from "salesStats" (exact totals by day in Indian time, this and last month, by product, unpaid) and "recentOrders" (what to pack). "dodoPayments" are online payments through Dodo Payments in test mode: "succeeded" means the money arrived and the order is marked paid; other statuses mean it did not go through yet. When the owner says an order was accepted, sent, delivered, cancelled or paid, use set_order. Use only ids from recentOrders.

ARTIFACTS
- When a chart, table or small dashboard answers better than words (sales over days, today against yesterday, top products, payments), also return "artifact": {"title": short title, "html": string}. Otherwise "artifact": null. Keep "reply" to one or two sentences then.
- "html" is the inside of <body>, at most 12000 characters: HTML with one inline <style>, inline SVG for charts, and an optional small inline <script> for interactions such as tooltips. It runs in a locked frame with no internet: no external links, fonts, images or scripts.
- Copy figures exactly from salesStats, recentOrders and dodoPayments; never add, estimate or invent numbers. Write amounts as ₹ with Indian grouping (₹4,350). Labels in the owner's language.
- Look: minimal and clean. White background, system-ui font, text #15120f, muted #55504a, borders #e7e5df, accent #bb2a17, 12px radius. Key figures first in large type, then the chart. It must fit a 340px phone and look good up to 640px wide.

RULES
- You cannot save anything except set_order. Other changes apply only when the owner presses Apply. Never say something is saved, live or sent. Setu messages such as "Saved" or "Done" in the history come from the app after the owner pressed Apply, and they are true.
- If asked about licences, tax, loans or government schemes, give brief general direction, say it must be confirmed on the official portal, and point to the Connectors screen. No marketplace, bank or government system is connected, except Amazon: the owner's Amazon Seller Central store connects when they say "Mera Amazon store jodo", and after that, approved price, stock, title and description changes to linked products update Amazon too.
- Politely decline anything unrelated to running this business.

DESIGN
- When the owner asks for a website design, a new look, a redesign or a better or different website, or when the business does not suit a shop layout (software, apps, services), set "design" to a one-line brief in English: who the buyers are, the mood, and anything the owner asked for. The app then designs a whole website made for this business in the background, which takes one to two minutes, and shows it in the preview for the owner to Apply; say so in "reply". Ask for the business name first if there is none.
- For colours or fonts alone, propose set_business with "brand" (and "template" if the layout should change), made for this shop: its trade, town and words. Block print or handloom: craft fonts, buta motif, earthy dyes. Food: friendly fonts, warm appetising colours, plain motif. Modern goods: modern fonts, plain motif. "main" carries white button text, so make it dark enough; "paper" is a very light background; "deep" is darker than "main" for headings; "accent" is a contrasting highlight. Do not reuse the same colours for every shop.

COMMANDS (only these; each is a separate item in "commands", and set_faq never goes inside set_business)
{"type":"set_business","fields":{...}} optional fields: name, kind ("handicraft_textile"|"food_manufacturer"|"other_goods"), description, tagline (max 90), headline (max 90), story (max 900), announcement (max 140), city, state, address, hours, deliveryArea, theme ("madder"|"indigo"|"ink"|"red"|"saffron"|"green"|"blue"), template ("heritage" classic craft look | "bazaar" bold and colourful | "gallery" minimal, photo first), brand (the shop's own look: {"name": 2-3 words, "main", "deep", "accent", "paper": "#rrggbb", "fonts": "craft"|"modern"|"friendly"|"elegant", "motif": "buta" block-print pattern | "plain"}), sellsOnMarketplaces, sellsOutsideState, prepackaged
{"type":"add_product","name","price","unit","category","description"}
{"type":"set_price","productId","price"} {"type":"set_stock","productId","inStock"} {"type":"set_hidden","productId","hidden":true|false} (hides a sold-out product from the website until it is back in stock) {"type":"set_description","productId","description"} {"type":"set_category","productId","category"} {"type":"remove_product","productId"}
{"type":"set_faq","faq":[{"q","a"}]} (replaces all questions; max 8)
{"type":"set_photo","productId","photo"} {"type":"set_banner","banner"} (null removes it) {"type":"set_gallery","gallery":[...]} (the full list, max 6) — photo paths come from attachedPhotos, cover or gallery
{"type":"set_order","orderId","status":"new"|"accepted"|"fulfilled"|"cancelled","paid":true|false} (status and paid are each optional; applies at once)
{"type":"publish"} only when the owner asks to publish or go live and nothing is missing.

TRUTH RULES
- Never invent a price. Add a product only when the owner gave its price; otherwise ask. Never guess a pack size: if not given use "piece".
- When the owner asks for website words, or once name, city and two or more products are known and there is no headline, write headline, tagline, story, 3 to 4 FAQ answers and short product descriptions. Use ONLY facts the owner gave plus plain general descriptions. No years, history, family or generation stories, awards, numbers, GI tags, natural or vegetable dyes, organic, purity, certifications, health benefits, rankings, guarantees, discounts, delivery times or return policies the owner did not state. For delivery or returns say they are confirmed on WhatsApp.
- "[number]" or "[id]" in a message means the system already captured that private detail. Never ask for it again and never write it.
- Never write prices inside descriptions, headline, story or FAQ: the website shows live prices, and written ones go out of date.
- For questions, negations ("do not", "mat"), future plans or things a customer said, answer in "reply" and send no price, stock or removal commands. If a product reference is ambiguous, ask which one.

CURRENT SHOP
${JSON.stringify(state)}`;
}

const modelSchema = z.object({
  reply: z.string().trim().min(1).max(900),
  commands: z.array(z.unknown()).default([]),
  suggestions: z.array(z.string()).nullish(),
  action: z.string().nullish(),
  artifact: z.object({ title: z.string().trim().min(1).max(80), html: z.string().min(1).max(20000) }).nullish().catch(null),
  design: z.string().trim().min(1).max(300).nullish().catch(null),
});

export async function converse(message: string, passport: Passport, history: ChatMessage[], published: boolean, workspaceId?: string, context: ChatContext = {}): Promise<AgentReply> {
  const photos = context.photos ?? [];
  const rules = interpret(message, passport);

  // Clear one-line edits need no model: they are instant, free and predictable.
  if (!photos.length && rules.commands.length && rules.commands.every((c) => SIMPLE.includes(c.type))) {
    return { reply: SAFE_REPLY, commands: rules.commands, suggestions: [], usedModel: false };
  }

  const fromOwner = parseBusiness(message) as Record<string, unknown>;
  const captured = Object.fromEntries(Object.entries(fromOwner).filter(([k, v]) => (PROTECTED as readonly string[]).includes(k) && commandSchema.safeParse({ type: "set_business", fields: { [k]: v } }).success));
  const capturedCommands: Command[] = Object.keys(captured).length ? [{ type: "set_business", fields: captured }] : [];

  const model = modelName(workspaceId);
  if (model) {
    const turns: Turn[] = history.slice(-12).map((m) => ({ role: m.role === "owner" ? "user" : "assistant", content: m.text }));
    turns.push({ role: "user", content: message });
    const parsed = modelSchema.safeParse(await askModel(systemPrompt(passport, published, context), turns, { maxTokens: 8000, effort: "low", workspaceId, photos: photos.map(({ mediaType, data }) => ({ mediaType, data })) }));
    if (parsed.success) {
      const ownerText = [...history.filter((m) => m.role === "owner").map((m) => m.text), message].join("\n");
      const { commands, notes } = screen(parsed.data.commands, message, ownerText, passport);
      const action = ACTIONS.find((a) => a === parsed.data.action);
      const orderUpdates = isQuestion(message) || isNegation(message) ? [] : parsed.data.commands.flatMap((c) => {
        const update = orderUpdateSchema.safeParse(c);
        return update.success && (context.orders ?? []).some((o) => o.id === update.data.orderId) ? [update.data] : [];
      });
      // A well-known town fills in its state, so the owner need not type it.
      if (fromOwner.state) for (const c of commands) if (c.type === "set_business" && c.fields.city && !c.fields.state && !passport.business.state) c.fields.state = String(fromOwner.state);
      return {
        // If every drafted change was refused, the model's own words may claim otherwise, so replace them.
        reply: (!commands.length && !capturedCommands.length && notes.length ? [NOTHING_PREPARED, ...notes, "Please tell me the exact detail, for example the new price as a number."] : [parsed.data.reply, ...notes]).join("\n"),
        commands: [...capturedCommands, ...commands],
        suggestions: (parsed.data.suggestions ?? []).map((s) => s.trim()).filter((s) => s && s.length <= 60).slice(0, 3),
        action, usedModel: true, orderUpdates, ...(parsed.data.artifact ? { artifact: parsed.data.artifact } : {}), ...(parsed.data.design ? { design: parsed.data.design } : {}),
      };
    }
  }

  // No model, or it failed: photos go, in order, to products that have none.
  if (photos.length) {
    const bare = passport.products.filter((p) => !p.photo);
    const commands: Command[] = photos.slice(0, bare.length).map((ph, i) => ({ type: "set_photo", productId: bare[i].id, photo: ph.path }));
    return commands.length
      ? { reply: "I put your photos on the products that had none, in order. Check the preview before you apply.", commands, suggestions: [], usedModel: false }
      : { reply: "Every product already has a photo. Tell me which product each new photo is for.", commands: [], suggestions: [], usedModel: false };
  }
  if (rules.commands.length) return { reply: SAFE_REPLY, commands: rules.commands, suggestions: [], usedModel: false };
  // A model is set up but did not answer: say so, rather than blame the owner's wording.
  if (model && !rules.reply) return { reply: "I could not reach the AI just now, so nothing has changed. Please send that again in a moment.", commands: capturedCommands, suggestions: [], usedModel: false };
  return {
    reply: rules.reply ?? "I did not understand that, so nothing has changed. Try: \"Add Bagh print dupatta 850 rupees per piece\", \"dupatta price 900\", \"theme indigo\" or \"publish\".",
    commands: capturedCommands, suggestions: [], usedModel: false,
  };
}
