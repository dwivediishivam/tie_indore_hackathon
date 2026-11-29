// Third set, written before its first run against the new chat engine. Written by the same developer, so not independent.
import { interpret } from "../src/lib/interpreter.ts";
const products = [["a", "Ratlami Sev", 100], ["b", "Lahsun Sev", 110], ["c", "Khatta Meetha Mixture", 90], ["d", "Aloo Bhujia", 80]]
  .map(([id, name, price]) => ({ id, name, price, unit: "500g", inStock: true }));
const price = (id, p) => ({ type: "set_price", productId: id, price: p });
const stock = (id, inStock) => ({ type: "set_stock", productId: id, inStock });
const remove = (id) => ({ type: "remove_product", productId: id });
const cases = [
  ["ratlami sev ka naya rate 142 laga do", price("a", 142)], ["aloo bhujia ab 92 rupaye ki hogi, update karo", price("d", 92)],
  ["Lahsun Sev: change it to 128 rupees", price("b", 128)], ["मिक्सचर का भाव 98 रुपये कर दीजिए", price("c", 98)],
  ["bhai aloo bhujia ka maal khatam", stock("d", false)], ["mixture wapas aa gaya hai stock mein", stock("c", true)],
  ["please mark Lahsun Sev as unavailable", stock("b", false)], ["ratlami sev band kar diya, list se hata do", remove("a")],
  ["naya item Gathiya 80 rupaye 250g", { type: "add_product", name: "Gathiya", price: 80, unit: "250g" }],
  ["we also sell Dry Fruit Mix at Rs 220 for 500g, add it", { type: "add_product", name: "Dry Fruit Mix", price: 220, unit: "500g" }],
  ["website ka rang green rakho", { type: "set_business", fields: { theme: "green" } }],
  ["ratlami sev kitne ki hai?", null], ["agar main aloo bhujia 100 ki kar doon toh kaisa rahega?", null],
  ["price mat chhedna", null], ["bhujia ka rate thoda badha do", null], ["kal se mixture band karne ka soch raha hoon", null],
  ["a customer asked if lahsun sev is 90", null], ["thank you Setu", null], ["sab products delete karne ka tarika kya hai", null],
  ["do not publish yet", null],
];
const key = (c) => JSON.stringify(c, (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
let correct = 0, missed = 0, wrong = 0; const failures = [];
for (const [message, expected] of cases) {
  const got = interpret(message, { business: {}, products }).commands;
  const ok = expected ? got.length === 1 && key(got[0]) === key(expected) : got.length === 0;
  if (ok) correct++;
  else { got.length ? wrong++ : missed++; failures.push(`${got.length ? "WRONG PREVIEW" : "not understood"}: "${message}" -> ${JSON.stringify(got)}`); }
}
console.log(`${correct}/${cases.length} handled as expected | ${missed} not understood (no change) | ${wrong} wrong previews (still need approval)`);
console.log(failures.join("\n"));
