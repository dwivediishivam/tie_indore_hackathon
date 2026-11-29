// Second set, written after the version 2 parser. First run on 30 November 2026 is the blind score.
import { interpret } from "../src/lib/interpreter.ts";
const products = [["a", "Ratlami Sev", 100], ["b", "Lahsun Sev", 110], ["c", "Khatta Meetha Mixture", 90], ["d", "Aloo Bhujia", 80]]
  .map(([id, name, price]) => ({ id, name, price, unit: "500g", inStock: true }));
const price = (id, p) => ({ type: "set_price", productId: id, price: p });
const stock = (id, inStock) => ({ type: "set_stock", productId: id, inStock });
const remove = (id) => ({ type: "remove_product", productId: id });
const cases = [
  ["bhai ratlami sev ka bhav 145 kar do", price("a", 145)], ["update price of lahsun sev to 135", price("b", 135)],
  ["aloo bhujia ki keemat ₹85 rakh do", price("d", 85)], ["Ratlami Sev now costs 160", price("a", 160)],
  ["khatta meetha 99 mein bechna hai", price("c", 99)], ["लहसुन सेव का रेट 115 करो", price("b", 115)],
  ["आलू भुजिया खत्म हो गई", stock("d", false)], ["ratlami sev finished", stock("a", false)],
  ["lahsun sev available hai ab", stock("b", true)], ["we have run out of aloo bhujia", stock("d", false)],
  ["take lahsun sev off the list", remove("b")], ["mixture ko catalogue se nikal do", remove("c")],
  ["add Poha Chivda 75 rupees per 250g", { type: "add_product", name: "Poha Chivda", price: 75, unit: "250g" }],
  ["Banana Chips add kar do 65 rs 200g", { type: "add_product", name: "Banana Chips", price: 65, unit: "200g" }],
  ["theme saffron karo", { type: "set_business", fields: { theme: "saffron" } }], ["store publish kar do", { type: "publish" }],
  ["ratlami sev ka daam kya hai", null], ["kya aloo bhujia khatam hai?", null], ["ratlami sev ka price kal badlenge", null],
  ["lahsun sev ko mat hatao", null], ["never delete the mixture", null], ["sev khatam ho gaya", null],
  ["customer bol raha hai ratlami sev 90 mein do", null], ["mera order 500 rupaye ka tha", null],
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
