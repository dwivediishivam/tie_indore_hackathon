import { randomUUID, type KeyObject } from "node:crypto";
import { appendEntry } from "./ledger.ts";
import { assertNoUnbackedClaims } from "./claims.ts";
import { signRecord } from "./signing.ts";
import { commandSchema, type Change, type Command, type Passport, type Proposal, type PublicRecord, type Workspace } from "./schema.ts";

import { ActionError } from "./errors.ts";
export { ActionError };

const FIELD_LABELS: Record<string, string> = {
  name: "Business name", tagline: "Tagline", theme: "Store colour", ownerName: "Owner name (private)", kind: "Business type", description: "Description",
  city: "City", state: "State", whatsapp: "WhatsApp number (public)", upiId: "UPI ID (public)",
  fssaiNumber: "FSSAI number (public, self-declared)", gstin: "GSTIN (public, self-declared)",
  turnoverRupees: "Yearly turnover (private)", sellsOnMarketplaces: "Sells through e-commerce platforms",
  sellsOutsideState: "Sells outside the state", prepackaged: "Sells pre-packed goods",
  address: "Shop address (public)", hours: "Opening hours (public)", deliveryArea: "Delivery area (public)", paymentLink: "Payment page link (public)",
};

const show = (v: unknown) => (v === undefined ? "not set" : typeof v === "boolean" ? (v ? "yes" : "no") : String(v));
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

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
          changes.push({ label: FIELD_LABELS[k] ?? k, before: show(before), after: show(v) });
          (next.business as Record<string, unknown>)[k] = v;
        }
        break;
      case "add_product":
        if (next.products.length >= 30) throw new ActionError("The prototype supports up to 30 products.");
        if (next.products.some((p) => p.name.toLowerCase() === c.name.toLowerCase()))
          throw new ActionError(`"${c.name}" is already in the catalogue. Change its price instead.`);
        next.products.push({ id: randomUUID(), name: c.name, price: c.price, unit: c.unit, inStock: true });
        changes.push({ label: `New product: ${c.name}`, before: "not listed", after: `${rupees(c.price)} / ${c.unit}` });
        break;
      case "set_price": {
        const p = productOf(next, c.productId);
        if (p.price === c.price) break;
        changes.push({ label: `Price of ${p.name}`, before: rupees(p.price), after: rupees(c.price) });
        p.price = c.price;
        break;
      }
      case "set_stock": {
        const p = productOf(next, c.productId);
        if (p.inStock === c.inStock) break;
        changes.push({ label: `Stock of ${p.name}`, before: p.inStock ? "in stock" : "out of stock", after: c.inStock ? "in stock" : "out of stock" });
        p.inStock = c.inStock;
        break;
      }
      case "set_description": {
        const p = productOf(next, c.productId);
        if (p.description === c.description) break;
        changes.push({ label: `Description of ${p.name}`, before: show(p.description), after: c.description });
        p.description = c.description;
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
        changes.push({ label: `Photo of ${p.name}`, before: p.photo ? "current photo" : "no photo", after: "new photo" });
        p.photo = c.photo;
        break;
      }
      case "set_banner":
        if ((next.banner ?? null) === c.banner) break;
        changes.push({ label: "Store banner (decorative, not a product photo)", before: next.banner ? "current banner" : "no banner", after: c.banner ? "new banner" : "removed" });
        if (c.banner) next.banner = c.banner; else delete next.banner;
        break;
      case "publish":
        publish = true;
        break;
    }
  }
  if (publish) {
    const missing = missingForPublish(next);
    if (missing.length) throw new ActionError(`Before publishing, add: ${missing.join(", ")}.`);
    changes.push({ label: "Storefront", before: "current version", after: "publish and sign" });
  }
  return { passport: next, changes, publish };
}

export function missingForPublish({ business, products }: Passport): string[] {
  const missing: string[] = [];
  if (!business.name) missing.push("business name");
  if (!business.city) missing.push("city");
  if (!business.whatsapp) missing.push("WhatsApp number");
  if (!products.length) missing.push("at least one product");
  return missing;
}

export function propose(ws: Workspace, commands: Command[], source: Proposal["source"]): Proposal {
  const { changes } = apply(ws.passport, commands);
  if (!changes.length) throw new ActionError("Nothing would change.");
  return { id: randomUUID(), baseVersion: ws.version, source, commands, preview: changes };
}

export function toPublicRecord(slug: string, version: number, { business: b, products, banner }: Passport, issuedAt: string): PublicRecord {
  return {
    schema: "vyapar-setu/public-record@1", slug, version, issuedAt, assurance: "self-declared",
    business: {
      name: b.name, description: b.description, tagline: b.tagline, theme: b.theme, city: b.city, state: b.state,
      whatsapp: b.whatsapp, upiId: b.upiId, fssaiNumber: b.fssaiNumber, gstin: b.gstin,
      address: b.address, hours: b.hours, deliveryArea: b.deliveryArea, paymentLink: b.paymentLink,
    },
    products: structuredClone(products),
    ...(banner ? { banner } : {}),
  };
}

/** The single path that mutates the Passport. It needs the id of the proposal the owner was shown. */
export function approve(ws: Workspace, proposalId: string, key: KeyObject, now = new Date().toISOString()): Workspace {
  const pending = ws.pending;
  if (!pending || pending.id !== proposalId) throw new ActionError("This proposal is no longer pending.");
  if (pending.baseVersion !== ws.version) throw new ActionError("The record changed after this preview. Please ask again.");
  const { passport, publish } = apply(ws.passport, pending.commands);
  const version = ws.version + 1;
  const live = publish || ws.published !== null;
  // Photos are large, so the log keeps a marker instead of the image bytes.
  const logged = pending.commands.map((c) => (c.type === "set_photo" ? { ...c, photo: "[image]" } : c.type === "set_banner" && c.banner ? { ...c, banner: "[image]" } : c));
  return {
    ...ws, passport, version, pending: null,
    published: live ? signRecord(toPublicRecord(ws.slug, version, passport, now), key) : null,
    ledger: appendEntry(ws.ledger, pending.source, logged, now),
  };
}
