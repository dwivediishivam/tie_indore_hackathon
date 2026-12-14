import { apply, toPublicRecord } from "./actions.ts";
import { exampleRecord } from "./example.ts";
import type { Business, Command, PublicRecord } from "./schema.ts";

export interface SampleShop { slug: string; trade: string; record: PublicRecord; credits?: PhotoCredit[] }

export interface PhotoCredit { product: string; author: string; licence: string; licenceUrl: string; source: string }

/** Licences of the sample photos in public/samples (see CREDITS.md there). */
const LICENCES = {
  "CC0": "https://creativecommons.org/publicdomain/zero/1.0/",
  "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/",
  "CC BY 3.0": "https://creativecommons.org/licenses/by/3.0/",
  "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
  "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/",
  "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
};
type Licence = keyof typeof LICENCES;

type Photo = { file: string; author: string; licence: Licence; source: string };
type Item = [name: string, price: number, unit: string, category: string, description: string, photo: Photo];

/** Made-up shops for the public directory, with openly licensed product photos. */
export const SAMPLE_SHOPS: SampleShop[] = [
  { slug: "reva-chhaap", trade: "Block prints", record: exampleRecord() },
  sample("malwa-namkeen", "Snacks", {
    name: "Malwa Namkeen", kind: "food_manufacturer", city: "Indore", state: "Madhya Pradesh", template: "bazaar",
    headline: "Indore ka chatpata namkeen", tagline: "Sev, bhujia and mixtures from Indore",
    description: "A sample snack shop from Indore with sev, bhujia and mixtures packed fresh for tea time.",
    story: "Malwa Namkeen is a sample shop made up for this demo. It shows how an Indore snack maker can list sev, bhujia and mixtures, take orders on WhatsApp and share a price list in one conversation.",
    brand: { name: "Malwa Chatpata", main: "#b3261e", deep: "#5a1d12", accent: "#d08c00", paper: "#fff8ec", fonts: "friendly", motif: "plain" },
  }, [
    ["Ratlami Sev", 120, "250 g", "Sev", "Thin, spicy sev with clove and black pepper.",
      { file: "ratlami-sev", author: "Randhirreddy", licence: "CC BY-SA 3.0", source: commons("Sev_2013-12-01_16-57.jpg") }],
    ["Aloo Bhujia", 90, "200 g", "Bhujia", "Crisp potato bhujia with a light masala.",
      { file: "aloo-bhujia", author: "Billjones94", licence: "CC BY-SA 4.0", source: commons("Bikaneri_bhujia_in_West_Bengal,_India,_photographed_by_Yogabrata_Chakraborty,_on_March_11,_2023.jpg") }],
    ["Khatta Meetha Mixture", 110, "250 g", "Mixtures", "Sweet and tangy mixture with sev, nuts and raisins.",
      { file: "khatta-meetha", author: "Nithyasrm", licence: "CC BY-SA 4.0", source: commons("Mixture.JPG") }],
    ["Poha Chivda", 80, "200 g", "Mixtures", "Roasted poha with peanuts and curry leaves.",
      { file: "poha-chivda", author: "PilotChicago", licence: "CC BY-SA 4.0", source: commons("Bowl_of_Chivda.jpg") }],
  ]),
  sample("narmada-weaves", "Handloom", {
    name: "Narmada Weaves", kind: "handicraft_textile", city: "Maheshwar", state: "Madhya Pradesh", template: "heritage",
    headline: "Woven on the banks of the Narmada", tagline: "Maheshwari sarees, dupattas and stoles",
    description: "A sample handloom shop from Maheshwar with sarees, dupattas and stoles.",
    story: "Narmada Weaves is a sample shop made up for this demo. It shows how a Maheshwar weaving family can put its sarees, dupattas and stoles online and keep prices up to date from a chat.",
    brand: { name: "Narmada Zari", main: "#1f5f7a", deep: "#163a52", accent: "#a8821c", paper: "#faf5ea", fonts: "craft", motif: "buta" },
  }, [
    ["Maheshwari Silk Cotton Saree", 3200, "piece", "Sarees", "Light silk-cotton saree with a contrast border.",
      { file: "saree", author: "Biswarup Ganguly", licence: "CC BY 3.0", source: commons("Cotton_Sarees_-_Kolkata_2003-10-30_00527.JPG") }],
    ["Cotton Dupatta", 850, "piece", "Dupattas", "Soft cotton dupatta with a woven stripe.",
      { file: "dupatta", author: "Bkbrahma1", licence: "CC BY 4.0", source: commons("Aronai_Bodo_traditional_scarf_Assam.jpg") }],
    ["Checked Stole", 650, "piece", "Stoles", "Everyday stole in a small check.",
      { file: "stole", author: "Gautam Daniel", licence: "CC BY 4.0", source: commons("Muga_Silk_Stole.jpg") }],
  ]),
  sample("nani-ka-achaar", "Pickles", {
    name: "Nani ka Achaar", kind: "food_manufacturer", city: "Lucknow", state: "Uttar Pradesh", template: "gallery",
    headline: "Pickles from Nani's recipe book", tagline: "Mango, lemon and mixed pickles in glass jars",
    description: "A sample pickle shop from Lucknow with mango, lemon and mixed vegetable pickles.",
    story: "Nani ka Achaar is a sample shop made up for this demo. It shows how a home kitchen can sell pickles by the jar, share a festive greeting and take orders on WhatsApp.",
    brand: { name: "Haldi Jar", main: "#8a4b00", deep: "#3f2600", accent: "#2f7d32", paper: "#fffbea", fonts: "friendly", motif: "plain" },
  }, [
    ["Aam ka Achaar", 220, "500 g jar", "Mango", "Raw mango pickle in mustard oil.",
      { file: "aam", author: "Cloud2225", licence: "CC BY-SA 4.0", source: commons("Homemade_Mango_pickle_North_Indian_style.jpg") }],
    ["Nimbu ka Achaar", 180, "400 g jar", "Lemon", "Sweet and sour lemon pickle.",
      { file: "nimbu", author: "Kandarpajit Kallol", licence: "CC0", source: commons("Lemon_Pickle_(Assamese_Nemur_Aachar).jpg") }],
    ["Mixed Sabzi Achaar", 200, "500 g jar", "Mixed", "Carrot, cauliflower and chilli pickle.",
      { file: "mixed", author: "Nairdeepa", licence: "CC BY-SA 4.0", source: commons("Carrot_achar.JPG") }],
  ]),
  sample("gond-kala-studio", "Art", {
    name: "Gond Kala Studio", kind: "handicraft_textile", city: "Bhopal", state: "Madhya Pradesh", template: "gallery",
    headline: "Stories painted in dots and lines", tagline: "Paintings, prints and cards",
    description: "A sample art studio from Bhopal selling paintings, prints and greeting cards.",
    story: "Gond Kala Studio is a sample shop made up for this demo. It shows how an artist can list original paintings next to affordable prints and cards, each with its own size and price.",
    brand: { name: "Forest Night", main: "#1d4a3a", deep: "#0f2a20", accent: "#c4632a", paper: "#f7f5ee", fonts: "elegant", motif: "plain" },
  }, [
    ["Tree of Life Painting", 2400, "12 × 16 in", "Paintings", "Acrylic on canvas board.",
      { file: "tree-of-life", author: "Durga Bai Vyam, Sarmaya Arts Foundation", licence: "CC BY 4.0", source: commons("2015.2.24_Durga_Bai_Gond.jpg") }],
    ["Peacock Print", 650, "A4 print", "Prints", "Printed on thick matte paper.",
      { file: "peacock", author: "Cleveland Museum of Art", licence: "CC0", source: commons("India,_Northern,_17th_century_-_Border_with_Peacock_Design_-_1925.798_-_Cleveland_Museum_of_Art.jpg") }],
    ["Greeting Cards", 300, "set of 6", "Cards", "Six cards with envelopes.",
      { file: "cards", author: "Tony Hisgett", licence: "CC BY 2.0", source: commons("Coloured_Cards_and_Envelopes_(3859554453).jpg") }],
  ]),
];

function sample(slug: string, trade: string, business: Business, items: Item[]): SampleShop {
  // Records only accept uploaded-media addresses, so build with stand-ins and swap in the sample files, as exampleRecord does.
  const standIn = (i: number) => `/media/shop-0000000000/${i.toString(16).padStart(64, "0")}.jpg`;
  const commands: Command[] = [
    { type: "set_business", fields: business },
    ...items.map(([name, price, unit, category, description]): Command => ({ type: "add_product", id: idFor(slug, name), name, price, unit, category, description })),
    ...items.map(([name], i): Command => ({ type: "set_photo", productId: idFor(slug, name), photo: standIn(i) })),
  ];
  const { passport } = apply({ business: {}, products: [] }, commands);
  const json = items.reduce((text, [, , , , , photo], i) => text.replaceAll(standIn(i), `/samples/${slug}/${photo.file}.jpg`), JSON.stringify(passport));
  const credits = items.map(([product, , , , , { author, licence, source }]) => ({ product, author, licence, licenceUrl: LICENCES[licence], source }));
  return { slug, trade, credits, record: toPublicRecord(`shop-${slug}`, 1, JSON.parse(json), "2026-12-14T00:00:00.000Z") };
}

/** Stable product ids, so a sample's links stay the same between builds. */
function idFor(slug: string, name: string) {
  let hash = 0;
  for (const ch of slug + name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return `00000000-0000-4000-8000-${hash.toString(16).padStart(12, "0")}`;
}

function commons(file: string) {
  return `https://commons.wikimedia.org/wiki/File:${file}`;
}
