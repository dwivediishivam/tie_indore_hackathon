import { apply, toPublicRecord } from "./actions.ts";
import { exampleRecord } from "./example.ts";
import type { Business, Command, PublicRecord } from "./schema.ts";

export interface SampleShop { slug: string; trade: string; record: PublicRecord }

type Item = [name: string, price: number, unit: string, category: string, description: string];

/** Made-up shops for the public directory. Only Reva Chhaap has pictures; the others show their product names. */
export const SAMPLE_SHOPS: SampleShop[] = [
  { slug: "reva-chhaap", trade: "Block prints", record: exampleRecord() },
  sample("malwa-namkeen", "Snacks", {
    name: "Malwa Namkeen", kind: "food_manufacturer", city: "Indore", state: "Madhya Pradesh", template: "bazaar",
    headline: "Indore ka chatpata namkeen", tagline: "Sev, bhujia and mixtures from Indore",
    description: "A sample snack shop from Indore with sev, bhujia and mixtures packed fresh for tea time.",
    story: "Malwa Namkeen is a sample shop made up for this demo. It shows how an Indore snack maker can list sev, bhujia and mixtures, take orders on WhatsApp and share a price list in one conversation.",
    brand: { name: "Malwa Chatpata", main: "#b3261e", deep: "#5a1d12", accent: "#d08c00", paper: "#fff8ec", fonts: "friendly", motif: "plain" },
  }, [
    ["Ratlami Sev", 120, "250 g", "Sev", "Thin, spicy sev with clove and black pepper."],
    ["Aloo Bhujia", 90, "200 g", "Bhujia", "Crisp potato bhujia with a light masala."],
    ["Khatta Meetha Mixture", 110, "250 g", "Mixtures", "Sweet and tangy mixture with sev, nuts and raisins."],
    ["Poha Chivda", 80, "200 g", "Mixtures", "Roasted poha with peanuts and curry leaves."],
  ]),
  sample("narmada-weaves", "Handloom", {
    name: "Narmada Weaves", kind: "handicraft_textile", city: "Maheshwar", state: "Madhya Pradesh", template: "heritage",
    headline: "Woven on the banks of the Narmada", tagline: "Maheshwari sarees, dupattas and stoles",
    description: "A sample handloom shop from Maheshwar with sarees, dupattas and stoles.",
    story: "Narmada Weaves is a sample shop made up for this demo. It shows how a Maheshwar weaving family can put its sarees, dupattas and stoles online and keep prices up to date from a chat.",
    brand: { name: "Narmada Zari", main: "#1f5f7a", deep: "#163a52", accent: "#a8821c", paper: "#faf5ea", fonts: "craft", motif: "buta" },
  }, [
    ["Maheshwari Silk Cotton Saree", 3200, "piece", "Sarees", "Light silk-cotton saree with a contrast border."],
    ["Cotton Dupatta", 850, "piece", "Dupattas", "Soft cotton dupatta with a woven stripe."],
    ["Checked Stole", 650, "piece", "Stoles", "Everyday stole in a small check."],
  ]),
  sample("nani-ka-achaar", "Pickles", {
    name: "Nani ka Achaar", kind: "food_manufacturer", city: "Lucknow", state: "Uttar Pradesh", template: "gallery",
    headline: "Pickles from Nani's recipe book", tagline: "Mango, lemon and mixed pickles in glass jars",
    description: "A sample pickle shop from Lucknow with mango, lemon and mixed vegetable pickles.",
    story: "Nani ka Achaar is a sample shop made up for this demo. It shows how a home kitchen can sell pickles by the jar, share a festive greeting and take orders on WhatsApp.",
    brand: { name: "Haldi Jar", main: "#8a4b00", deep: "#3f2600", accent: "#2f7d32", paper: "#fffbea", fonts: "friendly", motif: "plain" },
  }, [
    ["Aam ka Achaar", 220, "500 g jar", "Mango", "Raw mango pickle in mustard oil."],
    ["Nimbu ka Achaar", 180, "400 g jar", "Lemon", "Sweet and sour lemon pickle."],
    ["Mixed Sabzi Achaar", 200, "500 g jar", "Mixed", "Carrot, cauliflower and chilli pickle."],
  ]),
  sample("gond-kala-studio", "Art", {
    name: "Gond Kala Studio", kind: "handicraft_textile", city: "Bhopal", state: "Madhya Pradesh", template: "gallery",
    headline: "Stories painted in dots and lines", tagline: "Paintings, prints and cards",
    description: "A sample art studio from Bhopal selling paintings, prints and greeting cards.",
    story: "Gond Kala Studio is a sample shop made up for this demo. It shows how an artist can list original paintings next to affordable prints and cards, each with its own size and price.",
    brand: { name: "Forest Night", main: "#1d4a3a", deep: "#0f2a20", accent: "#c4632a", paper: "#f7f5ee", fonts: "elegant", motif: "plain" },
  }, [
    ["Tree of Life Painting", 2400, "12 × 16 in", "Paintings", "Acrylic on canvas board."],
    ["Peacock Print", 650, "A4 print", "Prints", "Printed on thick matte paper."],
    ["Greeting Cards", 300, "set of 6", "Cards", "Six cards with envelopes."],
  ]),
];

function sample(slug: string, trade: string, business: Business, items: Item[]): SampleShop {
  const commands: Command[] = [
    { type: "set_business", fields: business },
    ...items.map(([name, price, unit, category, description]): Command => ({ type: "add_product", id: idFor(slug, name), name, price, unit, category, description })),
  ];
  const { passport } = apply({ business: {}, products: [] }, commands);
  return { slug, trade, record: toPublicRecord(`shop-${slug}`, 1, passport, "2026-12-14T00:00:00.000Z") };
}

/** Stable product ids, so a sample's links stay the same between builds. */
function idFor(slug: string, name: string) {
  let hash = 0;
  for (const ch of slug + name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return `00000000-0000-4000-8000-${hash.toString(16).padStart(12, "0")}`;
}
