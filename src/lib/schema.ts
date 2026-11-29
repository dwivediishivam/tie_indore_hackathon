import { z } from "zod";

const text = (max: number) => z.string().trim().min(1).max(max);
const image = (max: number) => z.string().max(max).regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/);

/** Only known payment providers, so a store page cannot be used to send buyers to an arbitrary site. */
export const PAYMENT_HOSTS = ["razorpay.me", "rzp.io", "pages.razorpay.com", "payments.cashfree.com", "pmny.in", "paytm.me", "buy.stripe.com"];
export function isPaymentLink(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port && PAYMENT_HOSTS.includes(url.hostname);
  } catch { return false; }
}

export const businessSchema = z.object({
  name: text(80),
  ownerName: text(80),
  kind: z.enum(["food_manufacturer", "other_goods"]),
  description: text(300),
  tagline: text(90),
  theme: z.enum(["red", "saffron", "green", "blue"]),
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
}).partial();

export const productSchema = z.object({
  id: z.string(),
  name: text(60),
  price: z.number().positive().max(1_000_000),
  unit: text(20),
  inStock: z.boolean(),
  description: text(200).optional(),
  photo: image(100_000).optional(),
});

/** The only writes the system understands. Anything else, from any source, is rejected. */
export const commandSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("set_business"), fields: businessSchema.strict() }),
  z.strictObject({ type: z.literal("add_product"), name: text(60), price: productSchema.shape.price, unit: text(20) }),
  z.strictObject({ type: z.literal("set_price"), productId: z.string(), price: productSchema.shape.price }),
  z.strictObject({ type: z.literal("set_stock"), productId: z.string(), inStock: z.boolean() }),
  z.strictObject({ type: z.literal("set_description"), productId: z.string(), description: text(200) }),
  z.strictObject({ type: z.literal("remove_product"), productId: z.string() }),
  z.strictObject({ type: z.literal("set_photo"), productId: z.string(), photo: productSchema.shape.photo.unwrap() }),
  z.strictObject({ type: z.literal("set_banner"), banner: image(100_000).nullable() }),
  z.strictObject({ type: z.literal("publish") }),
]);

export type Business = z.infer<typeof businessSchema>;
export type Product = z.infer<typeof productSchema>;
export type Command = z.infer<typeof commandSchema>;

export interface Passport {
  business: Business;
  products: Product[];
  /** Decorative store banner. Never a product photo. */
  banner?: string;
}

/** What gets signed and shown publicly. Owner name, turnover and tax answers stay private. */
export interface PublicRecord {
  schema: "vyapar-setu/public-record@1";
  slug: string;
  version: number;
  issuedAt: string;
  assurance: "self-declared";
  business: Pick<Business, "name" | "description" | "tagline" | "theme" | "city" | "state" | "whatsapp" | "upiId" | "fssaiNumber" | "gstin" | "address" | "hours" | "deliveryArea" | "paymentLink">;
  products: Product[];
  banner?: string;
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

export interface Change { label: string; before: string; after: string }

export type OrderStatus = "new" | "accepted" | "fulfilled" | "cancelled";
export type PaymentMethod = "whatsapp" | "upi" | "link" | "simulated";

/** No buyer details are stored. "paid" is only ever the owner's own statement. */
export interface Order {
  id: string;
  at: string;
  items: { name: string; qty: number; price: number }[];
  total: number;
  method: PaymentMethod;
  status: OrderStatus;
  paid: boolean;
}

/** The owner's private note of where they are with an outside service. */
export type Progress = "started" | "applied" | "done";

export interface ChatMessage { role: "owner" | "setu"; text: string }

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
}

export const emptyWorkspace = (id: string, slug: string): Workspace => ({
  id, slug, version: 0,
  passport: { business: {}, products: [] },
  pending: null, published: null, ledger: [], orders: [], chat: [], progress: {},
});
