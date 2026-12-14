import { skeleton } from "./translit.ts";
import { commandSchema, type Command, type Passport, type Product } from "./schema.ts";

export interface Interpretation { commands: Command[]; reply?: string }

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s@.-]/gu, " ").replace(/\s+/g, " ").trim();
const title = (s: string) => s.trim().replace(/\s+/g, " ").replace(/(^|\s)\p{Ll}/gu, (m) => m.toUpperCase());
const toNumber = (s: string) => Number(s.replace(/,/g, ""));

/** Matches a product only when exactly one fits best, so an ambiguous name never changes the wrong price. */
export function matchProducts(message: string, products: Product[]): Product[] {
  const words = norm(message).split(" ");
  const exact = new Set(words);
  // Hindi-script words are compared by consonant sounds, so रतलामी matches "Ratlami".
  const sounds = new Set(words.filter((w) => /\p{Script=Devanagari}/u.test(w)).map(skeleton));
  const scored = products.map((p) => {
    const parts = norm(p.name).split(" ");
    const hits = parts.filter((w) => exact.has(w) || sounds.has(skeleton(w))).length;
    return { p, hits, full: hits === parts.length };
  }).filter((s) => s.hits > 0);
  const full = scored.filter((s) => s.full);
  const pool = full.length ? full : scored;
  const best = Math.max(0, ...pool.map((s) => s.hits));
  return pool.filter((s) => s.hits === best).map((s) => s.p);
}

const UNIT = String.raw`(\d+(?:\.\d+)?\s*(?:kg|g|gm|gram|grams|ml|l|litre|liter|pcs|piece|pieces|pack|packet|dozen)|kg|piece|pack|packet|dozen|litre)`;
const PRICE = String.raw`(?:₹|rs\.?\s*|inr\s*)?([\d,]+(?:\.\d{1,2})?)(?:\s*(?:rupees|rupaye|rs|\/-))?`;

function parseAddProduct(m: string): Command | null {
  // "add ratlami sev 100 rupees per 500g"  |  "ratlami sev add karo ₹100 500g"
  const head = /^(?:please\s+)?(?:add|new product|naya product)\s*:?\s+(.+)$/i.exec(m);
  const tail = /^(.+?)\s+(?:add|jodo|daalo|dalo)\s*(?:karo|kar do|kijiye)?\s+(.+)$/i.exec(m);
  const body = head?.[1] ?? (tail ? `${tail[1]} ${tail[2]}` : null);
  if (!body) return null;
  const unit = new RegExp(String.raw`(?:per\s+|\/\s*|\b)${UNIT}\b`, "i").exec(body);
  const rest = unit ? body.replace(unit[0], " ") : body;
  const price = new RegExp(String.raw`(?:\bat\s+|\bfor\s+|\bprice\s+|@\s*|\s)${PRICE}`, "i").exec(rest);
  if (!price) return null;
  const name = rest.slice(0, price.index).replace(/\b(product|ka|ki|ke|price|at|for)\b/gi, " ").replace(/[,:-]+/g, " ");
  if (!name.trim()) return null;
  return { type: "add_product", name: title(name), price: toNumber(price[1]), unit: unit?.[1].trim() ?? "pack" };
}

export function parseBusiness(message: string): Record<string, unknown> {
  const f: Record<string, unknown> = {};
  const grab = (re: RegExp) => re.exec(message)?.[1]?.trim();
  const name = grab(/(?:business|shop|dukaan|dukan|company|brand)(?:\s+ka)?\s+(?:name|naam)\s*(?:is|hai|:|=)?\s+(.+?)(?:\s+hai)?(?=[.,;]|$)/i);
  if (name) f.name = title(name);
  const owner = grab(/(?:owner(?:'s)? name|my name is|mera naam)\s*(?:is|:)?\s+([\p{L}\p{M} ]+?)(?:\s+hai)?(?=[.,;]|$)/iu);
  if (owner) f.ownerName = title(owner);
  const phone = grab(/(?:whatsapp|phone|mobile|number|contact)\D{0,20}?(?:\+?91[\s-]?)?([6-9]\d{9})(?!\d)/i);
  if (phone) f.whatsapp = phone;
  const upi = grab(/upi(?:\s*id)?\s*(?:is|hai|:|=)?\s*([\w.-]+@[a-z]+)/i);
  if (upi) f.upiId = upi;
  const fssai = grab(/fssai\D{0,25}?(\d{14})(?!\d)/i);
  if (fssai) f.fssaiNumber = fssai;
  const gstin = grab(/\b(\d{2}[a-z]{5}\d{4}[a-z][a-z\d]z[a-z\d])\b/i);
  if (gstin) f.gstin = gstin.toUpperCase();
  const turnover = /(?:turnover|sales)\D{0,25}?([\d,.]+)\s*(lakh|lac|crore|cr)?\b/i.exec(message);
  if (turnover) {
    const scale = /^cr/i.test(turnover[2] ?? "") ? 1e7 : turnover[2] ? 1e5 : 1;
    f.turnoverRupees = Math.round(toNumber(turnover[1]) * scale);
  }
  const description = grab(/(?:description|about)\s*(?::|is)\s*(.+)$/i);
  if (description) f.description = description;

  const m = norm(message);
  const places: [RegExp, string, string][] = [
    [/\b(indore|इंदौर)/, "Indore", "Madhya Pradesh"], [/\bujjain\b/, "Ujjain", "Madhya Pradesh"],
    [/\bbhopal\b/, "Bhopal", "Madhya Pradesh"], [/\bratlam\b(?!i)/, "Ratlam", "Madhya Pradesh"],
    [/\bdewas\b/, "Dewas", "Madhya Pradesh"], [/\bgwalior\b/, "Gwalior", "Madhya Pradesh"],
    [/\bjabalpur\b/, "Jabalpur", "Madhya Pradesh"],
    [/\bmaheshwar\b(?!i)/, "Maheshwar", "Madhya Pradesh"], [/\bchanderi\b(?! (?:sare|silk))/, "Chanderi", "Madhya Pradesh"],
    [/\b(?:from|in) bagh\b|\bbagh (?:village|gaon|se|mein|me)\b/, "Bagh", "Madhya Pradesh"],
  ];
  const place = places.find(([re]) => re.test(m));
  if (place) { f.city = place[1]; f.state = place[2]; }
  if (/\b(namkeen|sev|sweets?|mithai|snacks?|food|pickle|achaar|papad|masala|bakery|khana)\b|नमकीन/.test(m) && /\b(business|dukaan|dukan|shop|company|kaam|karobar|unit)\b|बिज़नेस|व्यापार/.test(m))
    f.kind = "food_manufacturer";
  else if (/\b(saree|sari|sarees|dupatta|kapda|kapde|cloth|clothes|textile|handloom|handicraft|block print\w*|bagh print\w*|garments?|boutique|craft)\b|कपड़/.test(m) && /\b(business|dukaan|dukan|shop|company|kaam|karobar|unit|sell|bechte|banate|make)\b|बिज़नेस|व्यापार/.test(m))
    f.kind = "handicraft_textile";

  const no = /\b(no|not|nahi|nahin|don't|dont|do not|without)\b/.test(m);
  if (/\b(marketplace|marketplaces|amazon|flipkart|zomato|swiggy|e-commerce|ecommerce)\b/.test(m) && /\b(sell|selling|bechta|bechti|bechte|bechna)\b/.test(m)) f.sellsOnMarketplaces = !no;
  if (/\b(outside (?:the |my )?state|other states?|inter-?state|dusre state|bahar ke state)\b/.test(m)) f.sellsOutsideState = !no;
  if (/\b(pre-?packed|prepackaged|packed|packaged|packet)\b/.test(m) && /\b(sell|selling|bechta|bechti|bechte|bechna|products?)\b/.test(m)) f.prepackaged = !no;
  return f;
}

export function interpret(message: string, passport: Passport): Interpretation {
  const raw = message.trim();
  const m = norm(raw);
  if (/^(publish|go live|store publish|publish (?:my |the )?(?:store|website|shop)|(?:store|website|dukaan|dukan) (?:publish|live) (?:karo|kar do))[.!]?$/i.test(raw))
    return { commands: [{ type: "publish" }] };

  // A question, or a plan for later, is never an instruction to change the record now.
  if (/[?？]\s*$|^(kya|what|should|shall|is|are|how|when|why|क्या)(\s|$)|\b(kal|tomorrow|next week|later|badlenge|karenge)\b/i.test(raw))
    return { commands: [], reply: "That looks like a question or a later plan, so nothing has changed. Tell me what to change now, without a question mark." };

  // Before parseAddProduct, which would read "<name> Amazon par daalo <barcode>" as a new product priced at the barcode.
  const listing = LISTING.exec(raw);
  if (listing) {
    const code = /(?:^|\D)(\d[\d -]{6,20}\d)(?!\d)/.exec(raw);
    const digits = code?.[1].replace(/\D/g, "") ?? "";
    if (digits.length < 8 || digits.length > 14)
      return { commands: [], reply: "Send the product's barcode (ISBN or EAN, 8 to 14 digits) with it, for example \"Amazon par daalo 9788173711466\". Nothing has changed." };
    const rest = raw.replace(listing[0], " ").replace(code![1], " ").replace(/\b(barcode|isbn|ean)\b/gi, " ");
    const target = referenced(rest, passport.products);
    return target.length === 1
      ? validated([{ type: "list_on_amazon", productId: target[0].id, barcode: digits }])
      : { commands: [], reply: `${pick(target)} Then say "<product name> Amazon par daalo <barcode>". Nothing has changed.` };
  }
  const rename = /^(.*?)\s*\b(title|naam|name)\s+(?:badlo|badal do|badlein|change karo|change to|change(?!\s+kar))\b\s*[:=-]?\s*(.+)$/i.exec(raw);
  // A bare "naam badlo: X" may mean the shop's name, so only "title" may leave the product unnamed.
  if (rename && (rename[1].trim() || /^title$/i.test(rename[2])) && !/\b(business|shop|dukaan|dukan|company|brand|mera|meri|my|owner)\b/i.test(rename[1])) {
    const target = referenced(rename[1], passport.products);
    const name = rename[3].replace(/^["'“‘]+|["'”’.!]+$/g, "").trim();
    return target.length === 1
      ? validated([{ type: "set_name", productId: target[0].id, name }])
      : { commands: [], reply: `${pick(target)} For example "Ratlami Sev ka naam badlo: Ratlami Sev Special". Nothing has changed.` };
  }

  const add = parseAddProduct(raw);
  if (add) return validated([add]);

  const named = matchProducts(raw, passport.products);

  const detail = /^(?:set\s+)?(address|pata|timings?|hours|opening hours|delivery area|delivery)\s*(?:is|hai|:|=)\s*(.+)$/i.exec(raw);
  if (detail) {
    const key = /^(address|pata)$/i.test(detail[1]) ? "address" : /^delivery/i.test(detail[1]) ? "deliveryArea" : "hours";
    return validated([{ type: "set_business", fields: { [key]: detail[2] } }]);
  }

  const colour = /\b(?:theme|colour|color|rang)\b/.test(m) ? /\b(madder|maroon|indigo|ink|black|charcoal|red|saffron|orange|green|blue)\b/.exec(m)?.[1] : undefined;
  const design = /\b(?:design|template|layout|style)\b/.test(m) ? /\b(heritage|bazaar|gallery)\b/.exec(m)?.[1] : undefined;
  if (colour || design) {
    const alias: Record<string, string> = { orange: "saffron", maroon: "madder", black: "ink", charcoal: "ink" };
    return validated([{ type: "set_business", fields: { ...(colour ? { theme: alias[colour] ?? colour } : {}), ...(design ? { template: design } : {}) } }]);
  }
  const tagline = /^(?:set\s+)?tagline\s*(?:is|hai|:|=)?\s+(.+)$/i.exec(raw)?.[1];
  if (tagline) return validated([{ type: "set_business", fields: { tagline } }]);
  const describe = /^(?:describe|description (?:for|of))\s+(.+?)\s*:\s*(.+)$/i.exec(raw);
  if (describe) {
    const target = matchProducts(describe[1], passport.products);
    return target.length === 1
      ? validated([{ type: "set_description", productId: target[0].id, description: describe[2] }])
      : { commands: [], reply: "Tell me exactly which product to describe. Nothing has changed." };
  }
  const priceIntent = /\b(price|rate|daam|dam|keemat|kimat|bhav)\b|दाम|कीमत|रेट|भाव/.test(m)
    || /\d\s*(?:ka|ki|ke)\s+(?:kar|kardo)\b|\d\s*(?:rupees|rupaye|rs)\s+(?:kar|kardo)\b/.test(m);
  const stockOut = /\b(out of stock|sold out|khatam|stock nahi|abhi .*nahi hai)\b|खत्म|ख़त्म/.test(m);
  const stockIn = !stockOut && /\b(in stock|back in stock|available|stock aa gaya)\b/.test(m);
  const remove = /\b(remove|delete|hata do|hatao|nikal do)\b|हटा/.test(m);
  const count = /\bstock\s*(?:is|hai|ko|:|=)?\s*(\d[\d,]*)\b/i.exec(raw) ?? /\b(\d[\d,]*)\s*(?:pcs|pieces?|units?|nag)?\s*(?:in\s+)?stock\b/i.exec(raw);
  if (priceIntent || stockOut || stockIn || remove || count) {
    if (/\b(don['’]?t|do not|never|mat)\b/i.test(raw) || /(^|\s)(मत|नहीं बदल)/.test(raw))
      return { commands: [], reply: "That sounds like something you don't want changed, so nothing has changed." };
    const targets = count ? referenced(raw.replace(count[0], " "), passport.products) : named;
    if (!targets.length) return { commands: [], reply: "I couldn't tell which product you mean. Please use its name from your catalogue." };
    if (targets.length > 1) return { commands: [], reply: `Which one: ${targets.map((p) => p.name).join(" or ")}? Nothing has changed.` };
    const productId = targets[0].id;
    if (priceIntent) {
      // Ignore pack sizes ("500g") so they are never read as the new price.
      const numbers = [...raw.replace(new RegExp(UNIT, "gi"), " ").matchAll(/[\d,]*\d(?:\.\d{1,2})?/g)].map((x) => toNumber(x[0]));
      if (numbers.length !== 1) return { commands: [], reply: `Tell me one new price for ${targets[0].name}, for example "price 120".` };
      if (/\b(badha|badhao|kam|ghata|increase|decrease|reduce|raise|discount|percent)\b|%/i.test(raw) && !/\b(to|se\b.*\bkar)\b/i.test(raw))
        return { commands: [], reply: "Please give the final price, not the amount to add or subtract." };
      return validated([{ type: "set_price", productId, price: numbers[0] }]);
    }
    if (count) {
      const quantity = toNumber(count[1]);
      return validated([{ type: "set_stock", productId, inStock: quantity > 0, quantity }]);
    }
    if (remove) return { commands: [{ type: "remove_product", productId }] };
    return { commands: [{ type: "set_stock", productId, inStock: stockIn }] };
  }

  const fields = parseBusiness(raw);
  if (Object.keys(fields).length) return validated([{ type: "set_business", fields }]);
  return { commands: [] };
}

/** Asking to connect, sync, check or see the Amazon store: a read-only catalogue import, never a listing or a change. */
export function isAmazonImportIntent(text: string): boolean {
  const m = text.toLowerCase().replace(/\s+/g, " ");
  // A barcode means listing one product; a price, stock or title with a number is an edit that reaches Amazon after Apply.
  if (LISTING.test(m) || /\d{8}/.test(m) || (/\b(price|daam|stock|title|quantity)\b/.test(m) && /\d/.test(m))) return false;
  // Clause by clause, so "on Amazon, link my Instagram" never ties the verb to Amazon.
  return m.split(/[,.;!?]/).some((clause) => /\bamazon\b/.test(clause) && AMAZON_ASK.test(clause));
}

const AMAZON_ASK = /\b(jodo|jod do|joddo|connect|link|import|sync|check|dekho|dikhao|show|listings?|products?|saman|maal|kya|kaun|kaunse|what|which|status|updates?|refresh)\b/;
const LISTING = /\b(?:amazon\s+(?:par|pe|per|on)\s+(?:daalo|dalo|daal do|dal do|daliye|list karo|lagao|bhejo)|list (?:it )?on amazon)\b/i;
// Words that never name a product, so "stock 450 karo" in a one-product shop is unambiguous.
const FILLER = /\b(ka|ki|ke|ko|ab|abhi|karo|kar|do|kardo|hai|please|set|update|change|the|to|is|of|product|item|iska|iski|iske|isko)\b/g;

/** The products a message refers to. A shop with one product needs no name when the message names nothing else. */
function referenced(text: string, products: Product[]): Product[] {
  const named = matchProducts(text, products);
  if (named.length || products.length !== 1) return named;
  return /\p{L}/u.test(norm(text).replace(FILLER, " ")) ? [] : products;
}

const pick = (found: Product[]) =>
  found.length ? `Which one: ${found.map((p) => p.name).join(" or ")}?` : "I couldn't tell which product you mean. Please use its name from your catalogue.";

function validated(commands: unknown[]): Interpretation {
  const result = commandSchema.array().safeParse(commands);
  return result.success ? { commands: result.data } : { commands: [], reply: result.error.issues[0]?.message ?? "That value is not valid." };
}
