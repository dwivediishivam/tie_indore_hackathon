// Rules first, then the connected model, exactly like /api/chat. Run: node --env-file=.env.local scripts/benchmark-ai.mjs 1|2
import { readFileSync } from "node:fs";
import { interpret } from "../src/lib/interpreter.ts";
import { interpretWithModel, modelName } from "../src/lib/llm.ts";
const set = process.argv[2] === "1" ? "benchmark.mjs" : "benchmark-blind2.mjs";
// Reuse the exact cases from the rules-only script.
const source = readFileSync(new URL(set, import.meta.url), "utf8");
const block = source.slice(source.indexOf("const products"), source.indexOf("const key"));
const { products, cases } = new Function(`${block}; return { products, cases };`)();
const key = (c) => JSON.stringify(c, (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
let correct = 0, missed = 0, wrong = 0, calls = 0; const failures = [];
for (const [message, expected] of cases) {
  let { commands, reply } = interpret(message, { business: {}, products });
  if (!commands.length && !reply) { calls++; commands = await interpretWithModel(message, { business: {}, products }); }
  const ok = expected ? commands.length === 1 && key(commands[0]) === key(expected) : commands.length === 0;
  if (ok) correct++;
  else { commands.length ? wrong++ : missed++; failures.push(`${commands.length ? "WRONG PREVIEW" : "not understood"}: "${message}" -> ${JSON.stringify(commands)}`); }
}
console.log(`model=${modelName()} | ${correct}/${cases.length} handled as expected | ${missed} not understood | ${wrong} wrong previews | ${calls} model calls`);
console.log(failures.join("\n"));
