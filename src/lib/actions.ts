import { randomUUID, type KeyObject } from "node:crypto";
import { appendEntry } from "./ledger.ts";
import { assertNoUnbackedClaims } from "./claims.ts";
import { signRecord } from "./signing.ts";
import { commandSchema, MEDIA_PATH, PUBLIC_FIELDS, type Change, type Command, type Passport, type Proposal, type PublicRecord, type Workspace } from "./schema.ts";

import { ActionError } from "./errors.ts";
import { pageProblems } from "./page.ts";
export { ActionError };

const FIELD_LABELS: Record<string, string> = {
  brand: "Brand kit",
  name: "Business name", tagline: "Tagline", theme: "Colour palette", template: "Website design", headline: "Website headline",
  story: "Our story", announcement: "Announcement bar", ownerName: "Owner name (private)", kind: "Business type", description: "Short description",
  city: "Town or city", state: "State", whatsapp: "WhatsApp number (public)", upiId: "UPI ID (public)",
  fssaiNumber: "FSSAI number (public, self-declared)", gstin: "GSTIN (public, self-declared)",
  turnoverRupees: "Yearly turnover (private)", sellsOnMarketplaces: "Sells through e-commerce platforms",
  sellsOutsideState: "Sells outside the state", prepackaged: "Sells pre-packed goods",
  address: "Shop address (public)", hours: "Opening hours (public)", deliveryArea: "Delivery area (public)", paymentLink: "Payment page link (public)",
};

const KIND_NAMES: Record<string, string> = { handicraft_textile: "Handicraft or textiles", food_manufacturer: "Food products", other_goods: "Other goods" };
const show = (v: unknown, key?: string) => (v === undefined ? "not set" : typeof v === "boolean" ? (v ? "yes" : "no") : key === "kind" ? KIND_NAMES[String(v)]
  : key === "brand" ? (v as { name: string }).name : String(v));
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const stockOf = (p: { inStock: boolean; quantity?: number }) => (p.quantity ? `${p.quantity} in stock` : p.inStock ? "in stock" : "out of stock");

function productOf(passport: Passport, id: string) {
  const product = passport.products.find((p) => p.id === id);
  if (!product) throw new ActionError("That product no longer exists.");
  return product;
}

/** Pure: returns the next passport plus a human-readable before/after list. */
export function apply(passport: Passport, commands: Command[]): { passport: Passport; changes: Change[]; publish: boolean } {
  const next: Passport = structuredClone(passport);
  const changes: Change[] = [];
  let publish = false;
  for (const raw of commands) {
    const c = commandSchema.parse(raw);
    assertNoUnbackedClaims(c);
    switch (c.type) {
      case "set_business":
        for (const [k, v] of Object.entries(c.fields)) {
          const before = (next.business as Record<string, unknown>)[k];
          if (before === v) continue;
          changes.push({ label: FIELD_LABELS[k] ?? k, before: show(before, k), after: show(v, k) });
          (next.business as Record<string, unknown>)[k] = v;
        }
        // Picking a preset colour replaces the brand kit.
        if (c.fields.theme && !c.fields.brand && next.business.brand) {
          changes.push({ label: FIELD_LABELS.brand, before: show(next.business.brand, "brand"), after: "preset colours" });
          delete next.business.brand;
        }
        break;
      case "add_product": {
        if (next.products.length >= 30) throw new ActionError("This version supports up to 30 products.");
        if (next.products.some((p) => p.name.toLowerCase() === c.name.toLowerCase()))
          throw new ActionError(`"${c.name}" is already in the catalogue. Change its price instead.`);
        const product = {
          id: c.id ?? randomUUID(), name: c.name, price: c.price, unit: c.unit, inStock: c.quantity === undefined || c.quantity > 0,
          ...(c.quantity !== undefined ? { quantity: c.quantity } : {}),
          ...(c.description ? { description: c.description } : {}), ...(c.category ? { category: c.category } : {}),
        };
        next.products.push(product);
        changes.push({ label: `New product: ${c.name}`, before: "not listed", after: `${rupees(c.price)} / ${c.unit}${c.quantity === undefined ? "" : `, ${stockOf(product)}`}` });
        break;
      }
      case "set_price": {
        const p = productOf(next, c.productId);
        if (p.price === c.price) break;
        changes.push({ label: `Price of ${p.name}`, before: rupees(p.price), after: rupees(c.price) });
        p.price = c.price;
        break;
      }
      case "set_name": {
        const p = productOf(next, c.productId);
        if (p.name === c.name) break;
        if (next.products.some((x) => x.id !== p.id && x.name.toLowerCase() === c.name.toLowerCase()))
          throw new ActionError(`"${c.name}" is already in the catalogue.`);
        changes.push({ label: `Name of ${p.name}`, before: p.name, after: c.name });
        p.name = c.name;
        break;
      }
      case "set_stock": {
        const p = productOf(next, c.productId);
        const inStock = c.quantity === undefined ? c.inStock : c.quantity > 0;
        if (p.inStock === inStock && (c.quantity === undefined || p.quantity === c.quantity)) break;
        const before = stockOf(p);
        p.inStock = inStock;
        // Without a count, an old one would contradict the new state.
        if (c.quantity === undefined) delete p.quantity; else p.quantity = c.quantity;
        changes.push({ label: `Stock of ${p.name}`, before, after: stockOf(p) });
        break;
      }
      case "set_description":
      case "set_category": {
        const p = productOf(next, c.productId);
        const key = c.type === "set_description" ? "description" : "category";
        const value = c.type === "set_description" ? c.description : c.category;
        if (p[key] === value) break;
        changes.push({ label: `${key === "description" ? "Description" : "Collection"} of ${p.name}`, before: show(p[key]), after: value });
        p[key] = value;
        break;
      }
      case "remove_product": {
        const p = productOf(next, c.productId);
        next.products = next.products.filter((x) => x.id !== p.id);
        changes.push({ label: `Remove ${p.name}`, before: rupees(p.price), after: "removed" });
        break;
      }
      case "set_photo": {
        const p = productOf(next, c.productId);
        if (c.aiPhoto && !c.original) throw new ActionError("An AI-styled photo must keep your original photo.");
        if (p.photo === c.photo) break;
        changes.push({ label: `Photo of ${p.name}`, before: p.photo ? "current photo" : "no photo", after: c.aiPhoto ? "AI-styled photo (original kept)" : "your photo", image: c.photo });
        p.photo = c.photo;
        if (c.original) p.original = c.original; else delete p.original;
        if (c.aiPhoto) p.aiPhoto = true; else delete p.aiPhoto;
        break;
      }
      case "set_banner":
        if ((next.banner ?? null) === c.banner) break;
        changes.push({ label: "Website cover picture", before: next.banner ? "current picture" : "none", after: c.banner ? (c.ai ? "AI illustration" : "your picture") : "removed", image: c.banner ?? undefined });
        if (c.banner) { next.banner = c.banner; next.bannerAi = Boolean(c.ai); }
        else { delete next.banner; delete next.bannerAi; }
        break;
      case "set_gallery":
        if (JSON.stringify(next.gallery ?? []) === JSON.stringify(c.gallery)) break;
        changes.push({ label: "Gallery", before: `${next.gallery?.length ?? 0} pictures`, after: `${c.gallery.length} pictures`, image: c.gallery[0] });
        next.gallery = c.gallery; next.galleryAi = Boolean(c.ai);
        break;
      case "set_hidden": {
        const p = productOf(next, c.productId);
        if (Boolean(p.hideWhenSoldOut) === c.hidden) break;
        changes.push({ label: `${p.name} while sold out`, before: c.hidden ? "shown on website" : "hidden from website", after: c.hidden ? "hidden from website" : "shown on website" });
        if (c.hidden) p.hideWhenSoldOut = true; else delete p.hideWhenSoldOut;
        break;
      }
      case "set_page": {
        if ((next.page?.html ?? null) === c.html) break;
        const problems = c.html ? pageProblems(c.html) : [];
        if (problems.length) throw new ActionError(`That website design is incomplete: ${problems[0]}`);
        changes.push({ label: "Website design", before: next.page ? "design made for your shop" : "standard layout", after: c.html ? "new design made for your shop" : "standard layout" });
        if (c.html) next.page = { html: c.html };
        else delete next.page;
        break;
      }
      case "set_faq":
        if (JSON.stringify(next.faq ?? []) === JSON.stringify(c.faq)) break;
        changes.push({ label: "Questions and answers", before: `${next.faq?.length ?? 0} questions`, after: c.faq.map((f) => f.q).join(" · ") || "none" });
        next.faq = c.faq;
        break;
      case "publish":
        publish = true;
        break;
      case "list_on_amazon": {
        const p = productOf(next, c.productId);
        changes.push({ label: "Amazon", before: "not listed", after: `add ${p.name} (barcode ${c.barcode})` });
        break;
      }
    }
  }
  if (publish) {
    const missing = missingForPublish(next);
    if (missing.length) throw new ActionError(`Before publishing, add: ${missing.join(", ")}.`);
    changes.push({ label: "Website", before: "current version", after: "publish and sign" });
  }
  return { passport: next, changes, publish };
}

export function missingForPublish({ business, products }: Passport): string[] {
  const missing: string[] = [];
  if (!business.name) missing.push("business name");
  if (!business.city) missing.push("town or city");
  if (!business.whatsapp) missing.push("WhatsApp number");
  if (!products.length) missing.push("at least one product");
  return missing;
}

/** Every image a set of commands refers to. */
export const mediaIn = (commands: unknown): string[] =>
  [...JSON.stringify(commands).matchAll(/"(\/media\/[^"]+)"/g)].map((m) => m[1]).filter((p) => MEDIA_PATH.test(p));

/** A workspace may only point at its own images, so one shop cannot use or reveal another's. */
export function assertOwnMedia(ws: Workspace, commands: Command[]) {
  const owned = new Set(ws.media ?? []);
  if (!mediaIn(commands).every((p) => owned.has(p))) throw new ActionError("That image is not one of your uploads.");
}

export function propose(ws: Workspace, commands: Command[], source: Proposal["source"]): Proposal {
  // New products get their id now, so later messages can refer to them before approval.
  const withIds = commands.map((c) => (c.type === "add_product" && !c.id ? { ...c, id: randomUUID() } : c));
  if (withIds.length > 80) throw new ActionError("That is a lot of changes at once. Apply the current preview first.");
  assertOwnMedia(ws, withIds);
  const { changes } = apply(ws.passport, withIds);
  if (!changes.length) throw new ActionError("Nothing would change.");
  return { id: randomUUID(), baseVersion: ws.version, source, commands: withIds, preview: changes };
}

/** Adds to a waiting preview instead of replacing it, so nothing the owner said gets lost. */
export function proposeMore(ws: Workspace, commands: Command[], source: Proposal["source"]): Proposal {
  const waiting = ws.pending && ws.pending.baseVersion === ws.version ? ws.pending.commands : [];
  return propose(ws, [...waiting, ...commands], source);
}

/** The passport as it would look if the waiting preview were applied. */
export function draftPassport(ws: Workspace): Passport {
  if (!ws.pending || ws.pending.baseVersion !== ws.version) return ws.passport;
  try { return apply(ws.passport, ws.pending.commands).passport; } catch { return ws.passport; }
}

export function toPublicRecord(slug: string, version: number, passport: Passport, issuedAt: string): PublicRecord {
  const { business, ...site } = structuredClone(passport);
  return {
    ...site,
    products: site.products.filter((p) => p.inStock || !p.hideWhenSoldOut),
    schema: "vyapar-setu/public-record@2", slug, version, issuedAt, assurance: "self-declared",
    business: Object.fromEntries(PUBLIC_FIELDS.filter((k) => business[k] !== undefined).map((k) => [k, business[k]])),
  };
}

/** The single path that mutates the Passport. It needs the id of the proposal the owner was shown. */
export function approve(ws: Workspace, proposalId: string, key: KeyObject, now = new Date().toISOString()): Workspace {
  const pending = ws.pending;
  if (!pending || pending.id !== proposalId) throw new ActionError("That change was already applied or discarded, maybe in another tab. The screen now shows the latest.");
  if (pending.baseVersion !== ws.version) throw new ActionError("The record changed after this preview. Please ask again.");
  assertOwnMedia(ws, pending.commands);
  const { passport, publish } = apply(ws.passport, pending.commands);
  const version = ws.version + 1;
  const live = publish || ws.published !== null;
  return {
    ...ws, passport, version, pending: null,
    published: live ? signRecord(toPublicRecord(ws.slug, version, passport, now), key) : null,
    ledger: appendEntry(ws.ledger, pending.source, pending.commands, now),
  };
}
