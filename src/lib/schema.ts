import { z } from "zod";
import type { Job } from "./jobs-types.ts";

const text = (max: number) => z.string().trim().min(1).max(max);

/** Images live in private storage under the shop's own folder; the file name is the SHA-256 of the bytes. */
export const MEDIA_PATH = /^\/media\/shop-[0-9a-f]{10}\/[0-9a-f]{64}\.(jpg|png|webp)$/;
export const mediaPath = z.string().regex(MEDIA_PATH, "That image is not one of your uploads.");

/** Only known payment providers, so a store page cannot be used to send buyers to an arbitrary site. */
export const PAYMENT_HOSTS = ["razorpay.me", "rzp.io", "pages.razorpay.com", "payments.cashfree.com", "pmny.in", "paytm.me", "buy.stripe.com"];
export function isPaymentLink(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port && PAYMENT_HOSTS.includes(url.hostname);
  } catch { return false; }
}

export const KINDS = ["handicraft_textile", "food_manufacturer", "other_goods"] as const;
export const THEMES_LIST = ["madder", "indigo", "ink", "red", "saffron", "green", "blue"] as const;
export const TEMPLATES = ["heritage", "bazaar", "gallery"] as const;

export const FONT_STYLES = ["craft", "modern", "friendly", "elegant"] as const;
export const MOTIFS = ["buta", "plain"] as const;
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a colour code such as #8e1f1b");
/** A shop's own look, usually proposed by the AI. palette() in themes.ts darkens colours that would be hard to read. */
export const brandSchema = z.strictObject({ name: text(40), main: hex, deep: hex, accent: hex, paper: hex, fonts: z.enum(FONT_STYLES), motif: z.enum(MOTIFS) });

export const businessSchema = z.object({
  name: text(80),
  ownerName: text(80),
  kind: z.enum(KINDS),
  description: text(300),
  tagline: text(90),
  theme: z.enum(THEMES_LIST),
  template: z.enum(TEMPLATES),
  headline: text(90),
  story: text(900),
  announcement: text(140),
  city: text(60),
  state: text(60),
  whatsapp: z.string().trim().regex(/^[6-9]\d{9}$/, "Use a 10-digit Indian mobile number"),
  upiId: z.string().trim().regex(/^[\w.-]{2,64}@[A-Za-z]{2,32}$/, "That does not look like a UPI ID"),
  fssaiNumber: z.string().trim().regex(/^\d{14}$/, "FSSAI numbers have 14 digits"),
  gstin: z.string().trim().toUpperCase().regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/, "That does not look like a GSTIN"),
  turnoverRupees: z.number().int().nonnegative().max(1e12),
  sellsOnMarketplaces: z.boolean(),
  sellsOutsideState: z.boolean(),
  prepackaged: z.boolean(),
  address: text(160),
  hours: text(60),
  deliveryArea: text(120),
  paymentLink: z.string().trim().max(200).refine(isPaymentLink, `Use an https payment page from: ${PAYMENT_HOSTS.join(", ")}`),
  brand: brandSchema,
}).partial();

export const price = z.number().positive().max(1_000_000);
export const quantity = z.number().int().min(0).max(9_999);
/** An ISBN or EAN. */
export const barcode = z.string().trim().regex(/^\d{8,14}$/, "A barcode has 8 to 14 digits.");

export const productSchema = z.object({
  id: z.string(),
  name: text(60),
  price,
  unit: text(30),
  inStock: z.boolean(),
  quantity: quantity.optional(),
  description: text(300).optional(),
  category: text(40).optional(),
  /** The picture shown first. */
  photo: mediaPath.optional(),
  /** The owner's own unedited picture, shown to buyers whenever `photo` was restyled by AI. */
  original: mediaPath.optional(),
  aiPhoto: z.boolean().optional(),
  /** Left off the website while sold out; it shows again once back in stock. */
  hideWhenSoldOut: z.boolean().optional(),
});

export const faqSchema = z.array(z.strictObject({ q: text(140), a: text(400) })).max(8);

/** The only writes the system understands. Anything else, from any source, is rejected. */
/** Longest website page Claude may write, in characters. */
export const PAGE_MAX = 120_000;

export const commandSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("set_business"), fields: businessSchema.strict() }),
  z.strictObject({ type: z.literal("add_product"), id: z.uuid().optional(), name: text(60), price, unit: text(30), quantity: quantity.optional(), description: text(300).optional(), category: text(40).optional() }),
  z.strictObject({ type: z.literal("set_price"), productId: z.string(), price }),
  z.strictObject({ type: z.literal("set_name"), productId: z.string(), name: text(60) }),
  /** When quantity is given, it decides inStock. */
  z.strictObject({ type: z.literal("set_stock"), productId: z.string(), inStock: z.boolean(), quantity: quantity.optional() }),
  z.strictObject({ type: z.literal("set_description"), productId: z.string(), description: text(300) }),
  z.strictObject({ type: z.literal("set_category"), productId: z.string(), category: text(40) }),
  z.strictObject({ type: z.literal("remove_product"), productId: z.string() }),
  z.strictObject({ type: z.literal("set_photo"), productId: z.string(), photo: mediaPath, original: mediaPath.optional(), aiPhoto: z.boolean().optional() }),
  z.strictObject({ type: z.literal("set_banner"), banner: mediaPath.nullable(), ai: z.boolean().optional() }),
  z.strictObject({ type: z.literal("set_gallery"), gallery: mediaPath.array().max(6), ai: z.boolean().optional() }),
  z.strictObject({ type: z.literal("set_faq"), faq: faqSchema }),
  z.strictObject({ type: z.literal("set_hidden"), productId: z.string(), hidden: z.boolean() }),
  /** A whole website page written by the model; null goes back to the standard layout. */
  z.strictObject({ type: z.literal("set_page"), html: z.string().max(PAGE_MAX).nullable() }),
  z.strictObject({ type: z.literal("publish") }),
  /** Changes nothing in the passport; it only plans an Amazon add_product job. */
  z.strictObject({ type: z.literal("list_on_amazon"), productId: z.string(), barcode }),
]);

export type Business = z.infer<typeof businessSchema>;
export type Product = z.infer<typeof productSchema>;
export type Command = z.infer<typeof commandSchema>;
export type Faq = z.infer<typeof faqSchema>;

export interface Passport {
  business: Business;
  products: Product[];
  /** Large picture at the top of the website. Never shown as a product. */
  banner?: string;
  bannerAi?: boolean;
  gallery?: string[];
  galleryAi?: boolean;
  faq?: Faq;
  /** A website page designed for this shop, with tokens for its live data (see page.ts). */
  page?: { html: string };
}

export const PUBLIC_FIELDS = ["name", "description", "tagline", "theme", "template", "headline", "story", "announcement", "kind", "city", "state",
  "whatsapp", "upiId", "fssaiNumber", "gstin", "address", "hours", "deliveryArea", "paymentLink", "brand"] as const;

/** What gets signed and shown publicly. Owner name, turnover and tax answers stay private. */
export interface PublicRecord extends Omit<Passport, "business"> {
  schema: "vyapar-setu/public-record@2";
  slug: string;
  version: number;
  issuedAt: string;
  assurance: "self-declared";
  business: Pick<Business, (typeof PUBLIC_FIELDS)[number]>;
}

export interface SignedRecord {
  record: PublicRecord;
  signature: string;
  algorithm: "Ed25519";
}

export interface LedgerEntry {
  seq: number;
  at: string;
  actor: "owner";
  source: "chat" | "form";
  commands: unknown[];
  prevHash: string;
  hash: string;
}

export interface Proposal {
  id: string;
  baseVersion: number;
  source: "chat" | "form";
  commands: Command[];
  preview: Change[];
}

export interface Change { label: string; before: string; after: string; image?: string }

export type OrderStatus = "new" | "accepted" | "fulfilled" | "cancelled";
export type PaymentMethod = "whatsapp" | "upi" | "link" | "dodo" | "simulated";

/** No buyer details are stored. "paid" is the owner's own statement, or Dodo's when dodoPaymentId is set. */
export interface Order {
  id: string;
  at: string;
  items: { name: string; qty: number; price: number }[];
  total: number;
  method: PaymentMethod;
  status: OrderStatus;
  paid: boolean;
  dodoPaymentId?: string;
}

/** The owner's private note of where they are with an outside service. */
export type Progress = "started" | "applied" | "done";

export interface ChatMessage {
  role: "owner" | "setu";
  text: string;
  images?: string[];
  /** Quick replies offered under an assistant message. */
  suggestions?: string[];
  /** A button that takes the owner to the right screen. */
  action?: "photos" | "banner" | "website" | "publish" | "share" | "products" | "orders" | "connectors" | "data";
  /** A chart or table the assistant drew; shown only inside a sandboxed frame. */
  artifact?: { title: string; html: string };
}

export interface Workspace {
  id: string;
  slug: string;
  version: number;
  passport: Passport;
  pending: Proposal | null;
  published: SignedRecord | null;
  ledger: LedgerEntry[];
  orders: Order[];
  chat: ChatMessage[];
  progress: Record<string, Progress>;
  /** Every image this workspace owns. */
  media: string[];
  /** Last 50 connector jobs. */
  jobs: Job[];
  /** Set while the model designs a website page in the background. */
  designing?: { since: string; brief: string };
  /** productId, then connector id, then external id. Outside the passport so approve() stays its only writer. */
  channelLinks: Record<string, Record<string, string>>;
}

export const emptyWorkspace = (id: string, slug: string): Workspace => ({
  id, slug, version: 0,
  passport: { business: {}, products: [] },
  pending: null, published: null, ledger: [], orders: [], chat: [], progress: {}, media: [],
  jobs: [], channelLinks: {},
});
