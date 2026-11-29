import type { Command } from "./schema.ts";

/** A fictional shop used to show the product. Its pictures are AI-generated samples. */
export const DEMO_PRODUCTS = [
  { key: "saree", name: "Bagh Print Cotton Saree", price: 2450, unit: "piece", category: "Wear", description: "Off-white cotton saree with red and black flower motifs and a wide red border." },
  { key: "dupatta", name: "Paisley Jaal Dupatta", price: 850, unit: "piece", category: "Wear", description: "Off-white dupatta with a dense paisley pattern and tasselled ends." },
  { key: "stole", name: "Indigo Geometric Stole", price: 550, unit: "piece", category: "Wear", description: "Indigo stole with white geometric printing and a red end border." },
  { key: "kurta", name: "Kurta Fabric Set", price: 1150, unit: "set of 2", category: "Fabric", description: "Two printed fabric lengths: one off-white with flower butis and one deep red." },
  { key: "bedsheet", name: "Mandala Double Bedsheet", price: 1650, unit: "set with 2 covers", category: "Home", description: "Double bedsheet with a central round motif and two matching pillow covers." },
  { key: "cushion", name: "Lattice Cushion Covers", price: 700, unit: "pair", category: "Home", description: "A pair of cushion covers with a red and black lattice flower print." },
] as const;

export const DEMO_FILES = [...DEMO_PRODUCTS.flatMap((p) => [`raw-${p.key}`, `pro-${p.key}`]), "hero", "blocks", "drying"];

export function demoCommands(media: Record<string, string>, ids: string[]): Command[] {
  return [
    { type: "set_business", fields: {
      name: "Reva Chhaap", kind: "handicraft_textile", city: "Bagh", state: "Madhya Pradesh", whatsapp: "9711878436",
      ownerName: "Demo Owner", template: "heritage", theme: "madder",
      tagline: "Hand block prints from Bagh, Madhya Pradesh",
      headline: "Printed by hand, one block at a time",
      description: "A demonstration shop for hand block-printed sarees, dupattas and home textiles from Bagh in Dhar district.",
      story: "Reva Chhaap is a demonstration shop inspired by the block-printing craft of Bagh, a town in Dhar district, Madhya Pradesh. A carved wooden block is dipped in colour and pressed onto cloth, again and again, until the pattern is complete. Because each impression is placed by hand, small differences between pieces are part of the character of the work.",
      announcement: "Demo shop: a fictional business with AI-generated sample images",
      address: "Sample workshop lane, Bagh, Dhar district", hours: "10 am to 6 pm", deliveryArea: "Across India, confirmed on WhatsApp",
    } },
    ...DEMO_PRODUCTS.flatMap((p, i): Command[] => [
      { type: "add_product", id: ids[i], name: p.name, price: p.price, unit: p.unit, category: p.category, description: p.description },
      { type: "set_photo", productId: ids[i], photo: media[`pro-${p.key}`], original: media[`raw-${p.key}`], aiPhoto: true },
    ]),
    { type: "set_banner", banner: media.hero, ai: true },
    { type: "set_gallery", gallery: [media.blocks, media.drying], ai: true },
    { type: "set_faq", faq: [
      { q: "How do I order?", a: "Add pieces to your bag and send the order on WhatsApp. We confirm stock, delivery and payment there." },
      { q: "Will my piece look exactly like the picture?", a: "Hand printing means small differences in placement and shade. Open a product to compare the styled picture with the original photo." },
      { q: "How should I care for printed cotton?", a: "A common practice is to wash printed cotton separately in cool water and dry it in the shade." },
      { q: "What are the delivery charges and return terms?", a: "These are confirmed with you on WhatsApp before you pay." },
    ] },
    { type: "publish" },
  ];
}
