import { PAGE_MAX, PUBLIC_FIELDS, type Passport, type PublicRecord } from "./schema.ts";

type Shop = Pick<PublicRecord, "business" | "products" | "banner" | "faq">;

/** Pulls the HTML document out of a model reply, or null when the reply has no whole document (for example, it was cut off). */
export function extractPage(reply: string): string | null {
  const start = reply.search(/<!doctype html|<html[\s>]/i);
  const end = reply.toLowerCase().lastIndexOf("</html>");
  return start < 0 || end < start ? null : reply.slice(start, end + "</html>".length);
}

/** Why a page would render broken or lose a shop feature; empty when it is safe to show. */
export function pageProblems(html: string): string[] {
  const problems: string[] = [];
  if (html.length > PAGE_MAX) problems.push(`The page is longer than ${PAGE_MAX} characters.`);
  if (!/^\s*(<!doctype html|<html)/i.test(html) || !/<\/html>\s*$/i.test(html)) problems.push("It must be one whole HTML document, from <!doctype html> to </html>.");
  if (!/<body[\s>]/i.test(html) || !/<\/body>/i.test(html)) problems.push("It needs a <body> element.");
  const block = /<!--setu:products-->([\s\S]*?)<!--\/setu:products-->/.exec(html);
  if (!block) problems.push("The products block <!--setu:products--> … <!--/setu:products--> is missing.");
  else if (!block[1].includes('data-setu-add="{{product.id}}"')) problems.push('Inside the products block, each product needs a button with data-setu-add="{{product.id}}".');
  if (!html.includes("data-setu-bag")) problems.push("It needs a bag button with the attribute data-setu-bag.");
  const opened = html.match(/<!--setu:if [\w.]+-->/g)?.length ?? 0;
  const closed = html.match(/<!--\/setu:if [\w.]+-->/g)?.length ?? 0;
  if (opened !== closed) problems.push("Every <!--setu:if key--> needs a matching <!--/setu:if key-->.");
  if (/<script\b[^>]*\bsrc=/i.test(html)) problems.push("Scripts must be inline; external scripts are blocked.");
  return problems;
}

/** The page with the shop's current data in place of its tokens. Every value is HTML-escaped. */
export function fillPage(html: string, shop: Shop): string {
  const b = shop.business;
  const shopValues: Record<string, string> = {
    "shop.name": b.name ?? "", "shop.tagline": b.tagline ?? "", "shop.description": b.description ?? "",
    "shop.headline": b.headline ?? b.tagline ?? b.name ?? "", "shop.story": b.story ?? "",
    "shop.city": b.city ?? "", "shop.state": b.state ?? "", "shop.place": [b.city, b.state].filter(Boolean).join(", "),
    "shop.address": b.address ?? "", "shop.hours": b.hours ?? "", "shop.delivery": b.deliveryArea ?? "",
    "shop.whatsapp": b.whatsapp ? `+91 ${b.whatsapp}` : "", "shop.whatsapp_link": b.whatsapp ? `https://wa.me/91${b.whatsapp}` : "",
    "shop.cover": shop.banner ?? shop.products.find((p) => p.photo)?.photo ?? placeholder(b.name ?? ""),
    "shop.year": String(new Date().getFullYear()),
    products: shop.products.length ? "yes" : "", faq: shop.faq?.length ? "yes" : "",
  };
  const withLoops = html
    .replace(/<!--setu:products-->([\s\S]*?)<!--\/setu:products-->/g, (_, block: string) => shop.products.map((p) => fill(p.inStock ? block : soldOut(block), {
      "product.id": p.id, "product.name": p.name, "product.price": `₹${p.price.toLocaleString("en-IN")}`, "product.unit": p.unit ?? "",
      "product.description": p.description ?? "", "product.category": p.category ?? "", "product.photo": p.photo ?? placeholder(p.name),
      "product.available": p.inStock ? "yes" : "", "product.soldout": p.inStock ? "" : "yes",
    })).join(""))
    .replace(/<!--setu:faq-->([\s\S]*?)<!--\/setu:faq-->/g, (_, block: string) => (shop.faq ?? []).map((f) => fill(block, { "faq.q": f.q, "faq.a": f.a })).join(""));
  // Anything still unresolved names a key that does not exist, so it is empty.
  return fill(withLoops, shopValues).replace(/<!--setu:if ([\w.]+)-->[\s\S]*?<!--\/setu:if \1-->/g, "").replace(/\{\{[\w.]+\}\}/g, "");
}

/** The page as a sandboxed document: a no-network policy first, and the bridge that hands bag clicks to the parent page. */
export function framePage(html: string, origin: string): string {
  const csp = `default-src 'none'; img-src ${origin} data: https:; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:; script-src 'unsafe-inline'; form-action 'none'; base-uri 'none'`;
  const head = `<meta http-equiv="Content-Security-Policy" content="${csp}"><style>[data-setu-soldout]{display:none!important}</style>`;
  // Meta tags from the page are dropped so it cannot redirect itself or relax the policy.
  const page = html.replace(/<meta\b[^>]*http-equiv[^>]*>/gi, "");
  const withHead = /<head[^>]*>/i.test(page) ? page.replace(/<head[^>]*>/i, (m) => m + head) : page.replace(/<html[^>]*>/i, (m) => `${m}<head>${head}</head>`);
  return withHead.replace(/<\/body>(?![\s\S]*<\/body>)/i, `${BRIDGE}</body>`);
}

/** The brief Claude designs from: the shop's public facts, what the owner asked for, the page to rework if any, and problems with a previous attempt. */
export function pagePrompt(passport: Passport, brief: string, problems: string[] = [], current?: string) {
  const b = passport.business;
  const facts = {
    business: Object.fromEntries(PUBLIC_FIELDS.filter((k) => b[k] !== undefined && !["whatsapp", "upiId", "paymentLink", "gstin", "fssaiNumber"].includes(k)).map((k) => [k, b[k]])),
    hasWhatsApp: Boolean(b.whatsapp), hasCoverPicture: Boolean(passport.banner),
    products: passport.products.slice(0, 40).map(({ name, price, unit, description, category, inStock, photo }) => ({ name, price, unit, description, category, inStock, hasPhoto: Boolean(photo) })),
    faqCount: passport.faq?.length ?? 0,
  };
  const retry = problems.length ? `\n\nYOUR PREVIOUS ATTEMPT WAS REJECTED. Fix these and write the whole page again:\n- ${problems.join("\n- ")}` : "";
  const rework = current ? `\n\nTHE CURRENT PAGE. Change what the owner asked for and keep the rest as it is, unless they ask for a completely new design:\n${current}` : "";
  return { system: `${PAGE_RULES}\n\nTHE BUSINESS (facts only; the page shows them through tokens):\n${JSON.stringify(facts)}\n\nWHAT THE OWNER ASKED FOR: ${brief || "A website that suits this business."}${rework}${retry}`, prompt: "Write the website now. Reply with the HTML document only." };
}

const BRIDGE = `<script>(()=>{const post=(m)=>parent.postMessage(m,"*");document.addEventListener("click",(e)=>{const t=e.target.closest&&e.target.closest("[data-setu-add],[data-setu-bag]");if(!t)return;e.preventDefault();post(t.hasAttribute("data-setu-add")?{setu:"add",id:t.getAttribute("data-setu-add")}:{setu:"bag"});});for(const a of document.querySelectorAll('a[href^="http"]'))a.target="_blank";addEventListener("message",(e)=>{if(e.source!==parent||typeof(e.data&&e.data.setuCount)!=="number")return;for(const n of document.querySelectorAll("[data-setu-count]"))n.textContent=e.data.setuCount;});(document.fonts?document.fonts.ready:Promise.resolve()).then(()=>post({setu:"ready"}));})()</script>`;

const PAGE_RULES = `You are a senior web designer. Write the complete public website for one small Indian business as ONE self-contained HTML document.

OUTPUT
- Reply with the HTML document only, from <!doctype html> to </html>. No markdown fences, no commentary. Keep it under 60000 characters.
- One <style> in <head>. You may load Google Fonts with <link> to fonts.googleapis.com. Nothing else external: no image URLs, CSS frameworks, icon fonts or script files. Draw icons and illustrations as inline SVG. A small inline <script> is fine for menus, tabs or accordions; it has no network access.

LIVE DATA: never type the shop's facts into the page; use these tokens, so later edits show up without a redesign.
- Shop: {{shop.name}} {{shop.tagline}} {{shop.headline}} {{shop.description}} {{shop.story}} {{shop.city}} {{shop.state}} {{shop.place}} {{shop.address}} {{shop.hours}} {{shop.delivery}} {{shop.whatsapp}} {{shop.whatsapp_link}} {{shop.cover}} (an image URL) {{shop.year}}
- Products: write ONE block <!--setu:products--> … <!--/setu:products-->; it repeats once per product. Inside it use {{product.name}} {{product.price}} (already formatted, like ₹1,250) {{product.unit}} {{product.description}} {{product.category}} {{product.photo}} (an image URL; always present) {{product.id}}. Every product needs a button with data-setu-add="{{product.id}}", which adds it to the bag. Product tokens work only inside this block; elsewhere they come out empty. The app hides the add button of a sold-out product, so show a short "Sold out" note with <!--setu:if product.soldout-->.
- Questions: an optional block <!--setu:faq--> … <!--/setu:faq--> repeats per question, with {{faq.q}} and {{faq.a}}.
- Conditions: <!--setu:if KEY--> … <!--/setu:if KEY--> shows its content only when KEY has a value. KEY is a shop token name (like shop.story or shop.whatsapp_link), products, faq, or inside the products block product.description, product.available or product.soldout. Wrap everything that can be empty, so the page never shows placeholder text or an empty section. Do not nest two conditions with the same KEY.
- Put a bag button with the attribute data-setu-bag in a sticky header, with <span data-setu-count>0</span> inside it for the item count. Buying happens only through data-setu-add and data-setu-bag: no forms, no checkout of your own.
- Links to WhatsApp use {{shop.whatsapp_link}}. In-page links use #ids.

DESIGN
- Make it fit this business. Software or an app gets a product website: a hero with a clear promise, features, how it works, plans (the products), questions, a footer. A food, craft or retail shop gets a shop website. Services get a services website.
- Give it a distinctive, tasteful identity that suits the business and its buyers: a deliberate palette, a type pairing, a layout with rhythm. Avoid generic template looks. If a brand kit is given, use its colours and character.
- Mobile first: it must look right from 360px to 1440px wide. Readable contrast, semantic HTML, alt text from {{product.name}}, visible focus states.

TRUTH
- Use only the facts given. You may write headings, section labels and short descriptive lines that follow from the products and description. Never invent prices, discounts, ratings, reviews, testimonials, customer or download counts, awards, certifications, health, purity or origin claims, delivery promises, or contact details.
- Write the website in English, as products are sold and marketed in English, unless the owner asked for another language.`;

function fill(block: string, values: Record<string, string>): string {
  return block
    .replace(/<!--setu:if ([\w.]+)-->([\s\S]*?)<!--\/setu:if \1-->/g, (whole, key: string, inner: string) => (key in values ? (values[key] ? fill(inner, values) : "") : whole))
    .replace(/\{\{([\w.]+)\}\}/g, (whole, key: string) => (key in values ? escapeHtml(values[key]) : whole));
}

/** Marks a sold-out product's add buttons, which the framed page hides. */
function soldOut(block: string): string {
  return block.replaceAll('data-setu-add="{{product.id}}"', 'data-setu-add="{{product.id}}" data-setu-soldout');
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function placeholder(name: string): string {
  const letter = escapeHtml((name.trim()[0] ?? "•").toUpperCase());
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#ece7df"/><text x="200" y="235" font-family="sans-serif" font-size="140" font-weight="700" text-anchor="middle" fill="#8a7f73">${letter}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
