import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { interpret } from "../src/lib/interpreter.ts";
import { apply, approve, propose, toPublicRecord, ActionError } from "../src/lib/actions.ts";
import { emptyWorkspace, commandSchema, type Workspace, type Command } from "../src/lib/schema.ts";
import { publicKeyOf, verifyRecord, signRecord } from "../src/lib/signing.ts";
import { findBreak } from "../src/lib/ledger.ts";
import { marketplaceCsv } from "../src/lib/exports.ts";
import { redact, withinDailyBudget } from "../src/lib/llm.ts";
import { converse, groundedInMessage, inventsFacts, screen } from "../src/lib/agent.ts";
import { exampleRecord } from "../src/lib/example.ts";
import { channelsFor } from "../src/lib/channels.ts";
import { upiLink } from "../src/lib/orders.ts";
import { isPaymentLink } from "../src/lib/schema.ts";
import { salesSummary } from "../src/lib/insights.ts";

const { privateKey } = generateKeyPairSync("ed25519");
const publicKey = publicKeyOf(privateKey);
const run = (ws: Workspace, commands: Command[]) => {
  const pending = propose(ws, commands, "chat");
  return approve({ ...ws, pending }, pending.id, privateKey);
};
const say = (ws: Workspace, message: string) => run(ws, interpret(message, ws.passport).commands);

function seeded() {
  let ws = emptyWorkspace("o1", "demo-namkeen");
  ws = say(ws, "Mera Indore mein namkeen ka business hai, online bechna hai");
  ws = say(ws, "Business name is Sample Malwa Namkeen. WhatsApp 9711878436");
  ws = say(ws, "Add Ratlami Sev 100 rupees per 500g");
  ws = say(ws, "Khatta Meetha Mixture add karo ₹90 400g");
  return say(ws, "publish");
}

test("opening Hinglish message fills the record", () => {
  const [c] = interpret("Mera Indore mein namkeen ka business hai, online bechna hai", { business: {}, products: [] }).commands;
  assert.deepEqual(c, { type: "set_business", fields: { city: "Indore", state: "Madhya Pradesh", kind: "food_manufacturer" } });
});

test("hero phrase changes only the named product, ignoring pack sizes", () => {
  const ws = seeded();
  const next = say(ws, "Ratlami sev ka price 120 karo");
  assert.deepEqual(next.passport.products.map((p) => p.price), [120, 90]);
  assert.equal(interpret("ratlami sev 500g ka rate ₹130 kar do", ws.passport).commands[0].type, "set_price");
});

test("ambiguous or relative price requests change nothing", () => {
  let ws = seeded();
  ws = say(ws, "add Lahsun Sev 110 rupees per 500g");
  for (const m of ["sev ka price 120 karo", "ratlami sev ka price 10 badha do", "ratlami sev price 100 or 120", "price 50 karo"])
    assert.equal(interpret(m, ws.passport).commands.length, 0, m);
});

test("stock, removal and publish phrases", () => {
  const ws = seeded();
  assert.equal(interpret("ratlami sev khatam ho gaya", ws.passport).commands[0].type, "set_stock");
  assert.equal(interpret("remove khatta meetha mixture", ws.passport).commands[0].type, "remove_product");
  assert.equal(interpret("store publish karo", ws.passport).commands[0].type, "publish");
  assert.equal(interpret("should I publish this next week?", ws.passport).commands.length, 0);
});

test("a preview never mutates the record", () => {
  const ws = seeded();
  const before = JSON.stringify(ws);
  propose(ws, interpret("ratlami sev ka price 120 karo", ws.passport).commands, "chat");
  assert.equal(JSON.stringify(ws), before);
});

test("writes need the matching, fresh proposal", () => {
  const ws = seeded();
  const pending = propose(ws, [{ type: "set_price", productId: ws.passport.products[0].id, price: 1 }], "chat");
  assert.throws(() => approve(ws, pending.id, privateKey), ActionError);
  assert.throws(() => approve({ ...ws, pending }, "guess", privateKey), ActionError);
  assert.throws(() => approve({ ...ws, pending, version: ws.version + 1 }, pending.id, privateKey), ActionError);
});

test("unknown or smuggled fields are rejected", () => {
  assert.equal(commandSchema.safeParse({ type: "delete_everything" }).success, false);
  assert.equal(commandSchema.safeParse({ type: "set_business", fields: { verified: true } }).success, false);
  assert.equal(commandSchema.safeParse({ type: "publish", force: true }).success, false);
});

test("publishing needs the minimum details", () => {
  assert.throws(() => apply({ business: {}, products: [] }, [{ type: "publish" }]), /Before publishing/);
});

test("signed record updates on approval and keeps private fields out", () => {
  let ws = seeded();
  ws = say(ws, "my name is Asha. turnover 20 lakh");
  ws = say(ws, "ratlami sev ka price 120 karo");
  assert.equal(ws.published!.record.products[0].price, 120);
  assert.equal(ws.published!.record.version, ws.version);
  assert.ok(verifyRecord(ws.published, publicKey));
  assert.doesNotMatch(JSON.stringify(ws.published), /Asha|turnover/);
});

test("altered or foreign-signed records fail verification", () => {
  const signed = seeded().published!;
  const edits: ((r: typeof signed.record) => void)[] = [
    (r) => { r.products[0].price = 1; }, (r) => { r.business.name = "Other"; }, (r) => { r.business.upiId = "attacker@upi"; },
    (r) => { r.business.fssaiNumber = "12345678901234"; }, (r) => { r.version += 1; }, (r) => { r.products.pop(); },
  ];
  for (const edit of edits) {
    const copy = structuredClone(signed);
    edit(copy.record);
    assert.equal(verifyRecord(copy, publicKey), false);
  }
  assert.equal(verifyRecord(signRecord(signed.record, generateKeyPairSync("ed25519").privateKey), publicKey), false);
  assert.equal(verifyRecord({ nonsense: true }, publicKey), false);
  assert.ok(verifyRecord(JSON.parse(JSON.stringify(signed)), publicKey));
});

test("change log detects edited, removed and reordered entries", () => {
  const { ledger } = seeded();
  assert.equal(findBreak(ledger), null);
  const edited = structuredClone(ledger);
  edited[1].commands = [];
  assert.equal(findBreak(edited), 2);
  assert.equal(findBreak(ledger.filter((_, i) => i !== 2)), 3);
  assert.equal(findBreak([ledger[1], ledger[0], ...ledger.slice(2)]), 1);
});

test("CSV export neutralises spreadsheet formulas", () => {
  const record = seeded().published!.record;
  record.products[0].name = "=HYPERLINK(1)";
  assert.match(marketplaceCsv(record), /"'=HYPERLINK\(1\)"/);
});

test("negated requests never propose a change", () => {
  const ws = seeded();
  for (const m of ["ratlami sev ka price mat badlo, 100 hi rakho", "don't remove ratlami sev", "ratlami sev delete mat karo", "do not change ratlami sev price 100"])
    assert.equal(interpret(m, ws.passport).commands.length, 0, m);
});

test("questions and later plans never propose a change", () => {
  const ws = seeded();
  for (const m of ["kya ratlami sev khatam hai?", "ratlami sev price 120?", "ratlami sev ka price kal badlenge 130", "should I remove ratlami sev"])
    assert.equal(interpret(m, ws.passport).commands.length, 0, m);
});

test("unproven claims are blocked wherever text is written", () => {
  const ws = seeded();
  const id = ws.passport.products[0].id;
  for (const description of ["100% pure and organic", "FSSAI approved recipe", "Cures diabetes", "India's No. 1 sev", "शुद्ध सेव"])
    assert.throws(() => propose(ws, [{ type: "set_description", productId: id, description }], "chat"), /Blocked/, description);
  assert.throws(() => propose(ws, [{ type: "set_business", fields: { tagline: "Government approved taste" } }], "form"), /Blocked/);
  assert.doesNotThrow(() => propose(ws, [{ type: "set_description", productId: id, description: "Crispy spiced sev, made in Indore." }], "chat"));
});

test("Hindi-script product commands match by sound, only when unambiguous", () => {
  let ws = seeded();
  assert.deepEqual(interpret("रतलामी सेव का दाम 125 करो", ws.passport).commands, [{ type: "set_price", productId: ws.passport.products[0].id, price: 125 }]);
  ws = say(ws, "add Lahsun Sev 110 rupees per 500g");
  assert.equal(interpret("सेव का दाम 125 करो", ws.passport).commands.length, 0);
});

test("AI drafts: invented prices are rejected and private numbers are not sent", () => {
  assert.equal(groundedInMessage({ type: "set_price", productId: "x", price: 120 }, "make it 120"), true);
  assert.equal(groundedInMessage({ type: "set_price", productId: "x", price: 120 }, "दाम १२० करो"), true);
  assert.equal(groundedInMessage({ type: "set_price", productId: "x", price: 110 }, "raise it by 10 from 100"), false);
  const sent = redact("call 9711878436, fssai 12345678901234, upi shop@okaxis, gstin 23ABCDE1234F1Z5, price 120");
  assert.doesNotMatch(sent, /9711878436|12345678901234|okaxis|23ABCDE/);
  assert.match(sent, /price 120/);
});

test("channels and UPI links come from the record", () => {
  const ws = seeded();
  const ids = channelsFor(ws.passport).map((c) => c.id);
  assert.ok(ids.includes("zomato") && ids.includes("udyam"));
  assert.ok(!channelsFor({ business: { kind: "other_goods" }, products: [] }).some((c) => c.only));
  const record = { ...ws.published!.record, business: { ...ws.published!.record.business, upiId: "shop@bank" } };
  const url = new URL(upiLink(record, { id: "r1", total: 240 }));
  assert.equal(url.searchParams.get("pa"), "shop@bank");
  assert.equal(url.searchParams.get("am"), "240.00");
});

test("daily model budget stops calls and resets next day", () => {
  process.env.LLM_DAILY_LIMIT = "2";
  assert.deepEqual([1, 2, 3].map(() => withinDailyBudget("2030-01-01")), [true, true, false]);
  assert.equal(withinDailyBudget("2030-01-02"), true);
  delete process.env.LLM_DAILY_LIMIT;
});

test("payment page links are limited to known providers", () => {
  for (const good of ["https://razorpay.me/@sampleshop", "https://rzp.io/l/abc"]) assert.equal(isPaymentLink(good), true, good);
  for (const bad of ["http://razorpay.me/x", "https://razorpay.me.evil.com/x", "https://evil.com/?u=razorpay.me", "https://user@razorpay.me/x", "https://razorpay.me:8443/x", "javascript:alert(1)"])
    assert.equal(isPaymentLink(bad), false, bad);
});

const SLUG = "shop-0123456789";
const pic = (n: string) => `/media/${SLUG}/${n.repeat(64)}.jpg`;
const withMedia = (...paths: string[]) => {
  let ws = emptyWorkspace("o1", SLUG);
  for (const m of ["Business name is Sample Chhaap. WhatsApp 9711878436", "Mera Bagh mein block print ka kaam hai", "add Cotton Stole 550 rupees per piece"]) ws = say(ws, m);
  return { ...ws, media: paths };
};

test("website details and pictures are signed and public; outside or foreign images are rejected", () => {
  let ws = withMedia(pic("a"), pic("b"));
  ws = say(ws, "address: 12 Sample Road, Bagh");
  ws = say(ws, "publish");
  const id = ws.passport.products[0].id;
  ws = run(ws, [{ type: "set_banner", banner: pic("a"), ai: true }, { type: "set_photo", productId: id, photo: pic("b"), original: pic("a"), aiPhoto: true }]);
  assert.equal(ws.published!.record.business.address, "12 Sample Road, Bagh");
  assert.equal(ws.published!.record.banner, pic("a"));
  assert.equal(ws.published!.record.products[0].original, pic("a"));
  assert.ok(verifyRecord(ws.published, publicKey));
  assert.throws(() => propose(ws, [{ type: "set_banner", banner: "https://evil.example/x.png" }], "form"));
  assert.throws(() => propose(ws, [{ type: "set_banner", banner: "data:image/jpeg;base64,AAAA" }], "form"));
  assert.throws(() => run(ws, [{ type: "set_banner", banner: pic("c") }]), ActionError, "a picture this shop never uploaded");
  assert.throws(() => run(ws, [{ type: "set_gallery", gallery: [`/media/shop-ffffffffff/${"a".repeat(64)}.jpg`] }]), ActionError);
});

test("an AI-styled photo cannot be used without keeping the original", () => {
  const ws = withMedia(pic("a"));
  assert.throws(() => propose(ws, [{ type: "set_photo", productId: ws.passport.products[0].id, photo: pic("a"), aiPhoto: true }], "form"), /original/i);
});

test("craft and material claims are blocked", () => {
  const ws = withMedia();
  for (const description of ["GI tagged Bagh print", "Made with natural vegetable dyes", "Pure silk, silk mark", "Eco-friendly and skin friendly"])
    assert.throws(() => propose(ws, [{ type: "set_description", productId: ws.passport.products[0].id, description }], "form"), /Blocked/, description);
});

test("model output is screened before the owner sees it", () => {
  const passport = withMedia().passport;
  const id = passport.products[0].id;
  const owner = "add dupatta 850 and write my website";
  const { commands } = screen([
    { type: "set_business", fields: { upiId: "attacker@upi", whatsapp: "9000000000", headline: "Printed by hand in Bagh", story: "Our family has printed for five generations." } },
    { type: "add_product", name: "Dupatta", price: 850, unit: "piece" },
    { type: "add_product", name: "Saree", price: 2400, unit: "piece" },
    { type: "set_banner", banner: pic("a") },
    { type: "publish" },
    { type: "delete_everything" },
  ], owner, owner, passport);
  // Photo commands pass the screen; apply() still refuses any path that is not the owner's upload.
  assert.deepEqual(commands, [{ type: "set_business", fields: { headline: "Printed by hand in Bagh" } }, { type: "add_product", name: "Dupatta", price: 850, unit: "piece" }, { type: "set_banner", banner: pic("a") }]);
  for (const message of ["kya stole khatam hai?", "do not remove the stole"])
    assert.equal(screen([{ type: "remove_product", productId: id }, { type: "set_stock", productId: id, inStock: false }], message, message, passport).commands.length, 0, message);
  assert.equal(screen([{ type: "publish" }], "ok publish my website", "ok publish my website", passport).commands.length, 1);
});

test("harmless shape mistakes in model output are repaired, and real failures are reported", () => {
  const owner = "saree 1800 and dupatta 650";
  const { commands, notes } = screen([
    { type: "add_product", name: "Saree", price: "1,800", unit: null, inStock: true, category: null },
    { type: "set_business", fields: { headline: "Sarees from Maheshwar", verified: true, faq: [{ question: "What do you sell?", answer: "Sarees." }] } },
  ], owner, owner, { business: {}, products: [] });
  assert.deepEqual(commands, [
    { type: "add_product", name: "Saree", price: 1800, unit: "piece" },
    { type: "set_business", fields: { headline: "Sarees from Maheshwar" } },
    { type: "set_faq", faq: [{ q: "What do you sell?", a: "Sarees." }] },
  ]);
  assert.equal(notes.length, 0);
  const failed = screen([{ type: "add_product", name: "", price: -1 }], owner, owner, { business: {}, products: [] });
  assert.equal(failed.commands.length, 0);
  assert.match(failed.notes[0], /could not be prepared/);
});

test("invented history and figures are caught", () => {
  assert.equal(inventsFacts("Crafting since 1952", "I make block prints", []), true);
  assert.equal(inventsFacts("Stoles at ₹550", "I make block prints", [550]), false);
  assert.equal(inventsFacts("Hand block prints from Bagh", "I make block prints", []), false);
});

test("without a model the chat still prepares clear edits and says so when it cannot", async () => {
  delete process.env.LLM_API_KEY;
  const passport = withMedia().passport;
  const priced = await converse("cotton stole price 600", passport, [], false);
  assert.equal(priced.commands[0].type, "set_price");
  assert.equal(priced.usedModel, false);
  const unknown = await converse("tell me a joke", passport, [], false);
  assert.equal(unknown.commands.length, 0);
  assert.match(unknown.reply, /nothing has changed|did not|try/i);
  const photo = { path: pic("b"), mediaType: "image/jpeg", data: "" };
  const placed = await converse("yeh dekho", passport, [], false, undefined, { photos: [photo] });
  assert.deepEqual(placed.commands, [{ type: "set_photo", productId: passport.products[0].id, photo: pic("b") }]);
});

test("the reply never claims a change that screening removed", async () => {
  const realFetch = globalThis.fetch;
  process.env.LLM_API_KEY = "test";
  process.env.LLM_BASE_URL = "https://model.invalid/v1";
  process.env.LLM_MODEL = "test-model";
  globalThis.fetch = async () => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ reply: "I have prepared the new price.", commands: [{ type: "set_price", productId: "x", price: 660 }] }) } }] }));
  try {
    const answer = await converse("make the stole 20 percent costlier", withMedia().passport, [], false);
    assert.equal(answer.commands.length, 0);
    assert.match(answer.reply, /not prepared any change/);
    assert.doesNotMatch(answer.reply, /I have prepared the new price/);
  } finally {
    globalThis.fetch = realFetch;
    delete process.env.LLM_API_KEY; delete process.env.LLM_BASE_URL; delete process.env.LLM_MODEL;
  }
});

test("theme and design requests are understood", () => {
  assert.deepEqual(interpret("theme maroon", { business: {}, products: [] }).commands[0], { type: "set_business", fields: { theme: "madder" } });
  assert.deepEqual(interpret("design gallery", { business: {}, products: [] }).commands[0], { type: "set_business", fields: { template: "gallery" } });
});

test("the demo shop is valid, makes no blocked claim and keeps private fields out", () => {
  const record = exampleRecord();
  assert.equal(record.business.name, "Reva Chhaap");
  assert.equal(record.products.length, 6);
  assert.ok(record.products.every((p) => p.photo && p.original && p.aiPhoto));
  assert.doesNotMatch(JSON.stringify(record), /ownerName|Demo Owner|turnover/);
  assert.match(record.business.announcement!, /Demo shop/);
});

test("sales summary ignores test and cancelled orders", () => {
  const order = (method: "simulated" | "upi", status: "new" | "cancelled", paid: boolean) => ({ id: "a", at: "", items: [{ name: "Sev", qty: 2, price: 50 }], total: 100, method, status, paid });
  assert.deepEqual(salesSummary([order("upi", "new", true), order("simulated", "new", false), order("upi", "cancelled", true)]), { count: 1, requested: 100, received: 100, top: [["Sev", 2]] });
});

test("with WORKER_URL set, model calls go signed and masked to the Claude Code worker, only for listed workspaces", async () => {
  const { createServer } = await import("node:http");
  const { askModel, modelName } = await import("../src/lib/llm.ts");
  const { verify } = await import("../src/lib/worker-auth.ts");
  const secret = "s".repeat(32);
  let seen: { valid: boolean; body: { system: string; turns: { content: string }[] } } | undefined;
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c)).on("end", () => {
      seen = { valid: verify(body, req.headers, secret, Date.now() / 1000), body: JSON.parse(body) };
      res.end(JSON.stringify({ text: 'Sure! {"reply":"ok","commands":[]}' }));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  Object.assign(process.env, { WORKER_URL: `http://127.0.0.1:${(server.address() as { port: number }).port}/`, WORKER_SECRET: secret });
  try {
    assert.equal(modelName(), "claude-opus-5-5 via Claude Code");
    assert.deepEqual(await askModel("sys", [{ role: "user", content: "UPI me@okaxis, call 9711878436" }]), { reply: "ok", commands: [] });
    assert.equal(seen?.valid, true);
    assert.equal(seen?.body.turns[0].content, "UPI [id], call [number]");
    process.env.CLAUDE_CODE_WORKSPACES = "owner-1, owner-2";
    seen = undefined;
    assert.equal(modelName("visitor"), null);
    assert.equal(await askModel("sys", [{ role: "user", content: "hi" }], { workspaceId: "visitor" }), null);
    const last = () => seen;
    assert.equal(last(), undefined);
    assert.equal(modelName("owner-2"), "claude-opus-5-5 via Claude Code");
    await askModel("sys", [{ role: "user", content: "hi" }], { workspaceId: "owner-2" });
    assert.equal((last()?.body as { workspace?: string })?.workspace, "owner-2");
    process.env.WORKER_SECRET = "w".repeat(32);
    await askModel("sys", [{ role: "user", content: "hi" }], { workspaceId: "owner-2" });
    assert.equal(last()?.valid, false);
  } finally {
    delete process.env.WORKER_URL;
    delete process.env.WORKER_SECRET;
    delete process.env.CLAUDE_CODE_WORKSPACES;
    server.close();
  }
  assert.equal(modelName(), null);
});

test("a brand kit sets the site's look, stays readable, and a preset colour replaces it", async () => {
  const { contrast, palette } = await import("../src/lib/themes.ts");
  const brand = { name: "Sunny namkeen", main: "#ffd54f", deep: "#ffb300", accent: "#fff59d", paper: "#222222", fonts: "friendly" as const, motif: "plain" as const };
  const look = palette({ brand });
  assert.ok(contrast(look.main, "#ffffff") >= 4.5 && contrast(look.main, look.paper) >= 4.5);
  assert.ok(contrast(look.deep, look.paper) >= 7 && contrast(look.accent, look.paper) >= 3);
  assert.equal(look.paper, "#faf8f4");
  assert.deepEqual([look.fonts.label, look.motif, palette({}).motif], ["Friendly", "plain", "buta"]);
  assert.equal(commandSchema.safeParse({ type: "set_business", fields: { brand: { ...brand, main: "yellow" } } }).success, false);

  let ws = run(seeded(), [{ type: "set_business", fields: { brand } }]);
  assert.equal(ws.published!.record.business.brand?.name, "Sunny namkeen");
  ws = run(ws, [{ type: "set_business", fields: { theme: "indigo" } }]);
  assert.equal(ws.passport.business.brand, undefined);
});

test("a sold-out product can be left off the website until it is back in stock", () => {
  const ws = withMedia();
  const id = ws.passport.products[0].id;
  const run = (commands: Command[]) => apply(ws.passport, commands).passport;
  const hidden = run([{ type: "set_stock", productId: id, inStock: false }, { type: "set_hidden", productId: id, hidden: true }]);
  assert.equal(toPublicRecord("shop-x", 2, hidden, "2026-12-14T00:00:00Z").products.length, 0);
  const back = apply(hidden, [{ type: "set_stock", productId: id, inStock: true }]).passport;
  assert.equal(toPublicRecord("shop-x", 3, back, "2026-12-14T00:00:00Z").products.length, 1);
  assert.deepEqual(screen([{ type: "set_hidden", productId: id, hidden: true }], "do not hide the stole", "do not hide the stole", ws.passport).commands, []);
});

test("when no AI answers, chat says so instead of blaming the owner's wording", async () => {
  const saved = { url: process.env.WORKER_URL, secret: process.env.WORKER_SECRET, only: process.env.CLAUDE_CODE_WORKSPACES, key: process.env.LLM_API_KEY };
  Object.assign(process.env, { WORKER_URL: "http://127.0.0.1:9", WORKER_SECRET: "s".repeat(32) });
  delete process.env.CLAUDE_CODE_WORKSPACES;
  delete process.env.LLM_API_KEY;
  try {
    const answer = await converse("I need a website for Servey, a software product for Mac remote access", withMedia().passport, [], false, "ws-test");
    assert.match(answer.reply, /could not reach the AI/);
    assert.equal(answer.commands.length, 0);
  } finally {
    for (const [name, value] of [["WORKER_URL", saved.url], ["WORKER_SECRET", saved.secret], ["CLAUDE_CODE_WORKSPACES", saved.only], ["LLM_API_KEY", saved.key]] as const)
      if (value === undefined) delete process.env[name]; else process.env[name] = value;
  }
});

test("any ask to connect, sync, check or see the Amazon store starts the read-only import, and nothing else does", async () => {
  const { isAmazonImportIntent } = await import("../src/lib/interpreter.ts");
  for (const yes of ["Mera Amazon store jodo", "can you check my amazon seller acocunt and sync updates?", "Amazon pe kya kya hai?", "sync my Amazon", "show my amazon listings", "connect Amazon"])
    assert.equal(isAmazonImportIntent(yes), true, yes);
  for (const no of ["on Amazon, link my Instagram", "Banarasi saree Amazon par daalo 8901234567890", "Amazon pe saree ka price 499 karo", "update images", "Flipkart store jodo", "amazon stock 5 karo"])
    assert.equal(isAmazonImportIntent(no), false, no);
});
