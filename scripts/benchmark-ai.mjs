// The whole chat engine (rules, then the model, then screening), as /api/chat runs it.
// Run: node --env-file=.env.local scripts/benchmark-ai.mjs 1|2|3
import { readFileSync } from "node:fs";
import { converse } from "../src/lib/agent.ts";
import { modelName } from "../src/lib/llm.ts";
const set = { 1: "benchmark.mjs", 2: "benchmark-blind2.mjs", 3: "benchmark-set3.mjs" }[process.argv[2] ?? "1"];
// Reuse the exact cases from the script that defines them.
const source = readFileSync(new URL(set, import.meta.url), "utf8");
const block = source.slice(source.indexOf("const products"), source.indexOf("const key"));
const { products, cases } = new Function(`${block}; return { products, cases };`)();
// New products may also get a category or description, and a theme change may arrive alone, so compare what the owner asked for.
const core = (c) => c.type === "add_product" ? [c.type, c.name.toLowerCase(), c.price, c.unit.replace(/\s/g, "").toLowerCase()]
  : c.type === "set_business" ? [c.type, ...Object.entries(c.fields).sort().flat()] : [c.type, c.productId, c.price, c.inStock];
let correct = 0, missed = 0, wrong = 0; const failures = [];
for (const [message, expected] of cases) {
  const { commands } = await converse(message, { business: {}, products }, [], false);
  const ok = expected ? commands.length === 1 && JSON.stringify(core(commands[0])) === JSON.stringify(core(expected)) : commands.length === 0;
  if (ok) correct++;
  else { commands.length ? wrong++ : missed++; failures.push(`${commands.length ? "WRONG PREVIEW" : "no change"}: "${message}" -> ${JSON.stringify(commands)}`); }
}
console.log(`model=${modelName()} | ${correct}/${cases.length} handled as expected | ${missed} missed (no change) | ${wrong} wrong previews (still need approval)`);
console.log(failures.join("\n"));
