import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { interpret } from "../src/lib/interpreter.ts";
import { apply, approve, propose, ActionError } from "../src/lib/actions.ts";
import { emptyWorkspace, commandSchema, type Workspace, type Command } from "../src/lib/schema.ts";
import { publicKeyOf, verifyRecord, signRecord } from "../src/lib/signing.ts";
import { findBreak } from "../src/lib/ledger.ts";
import { checklist } from "../src/lib/compliance.ts";
import { marketplaceCsv } from "../src/lib/exports.ts";
import { groundedInMessage, redact, withinDailyBudget } from "../src/lib/llm.ts";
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

test("FSSAI tiers follow the April 2026 thresholds", () => {
  const tier = (turnoverRupees: number) => checklist({ kind: "food_manufacturer", turnoverRupees })[0].title;
  assert.equal(tier(1_500_000), "FSSAI Registration");
  assert.equal(tier(15_000_000), "FSSAI Registration");
  assert.equal(tier(15_000_001), "FSSAI State Licence");
  assert.equal(tier(500_000_001), "FSSAI Central Licence");
  assert.equal(checklist({ kind: "food_manufacturer" })[0].status, "confirm");
});

test("a typed licence number is never shown as verified", () => {
  const item = checklist({ kind: "food_manufacturer", fssaiNumber: "12345678901234", turnoverRupees: 1 })[0];
  assert.equal(item.status, "confirm");
  assert.match(item.why, /not been checked/);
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
  assert.ok(!channelsFor({ business: { kind: "other_goods" }, products: [] }).some((c) => c.foodOnly));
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

test("new website fields and the banner are signed and public; bad images are rejected", () => {
  let ws = seeded();
  ws = say(ws, "address: 12 Sample Road, Indore");
  ws = say(ws, "timings: 10 am to 8 pm");
  const banner = "data:image/jpeg;base64,AAAA";
  const proposal = propose(ws, [{ type: "set_banner", banner }], "form");
  ws = approve({ ...ws, pending: proposal }, proposal.id, privateKey);
  assert.equal(ws.published!.record.business.address, "12 Sample Road, Indore");
  assert.equal(ws.published!.record.business.hours, "10 am to 8 pm");
  assert.equal(ws.published!.record.banner, banner);
  assert.doesNotMatch(JSON.stringify(ws.ledger), /AAAA/);
  assert.throws(() => propose(ws, [{ type: "set_banner", banner: "https://evil.example/x.png" }], "form"));
});

test("sales summary ignores test and cancelled orders", () => {
  const order = (method: "simulated" | "upi", status: "new" | "cancelled", paid: boolean) => ({ id: "a", at: "", items: [{ name: "Sev", qty: 2, price: 50 }], total: 100, method, status, paid });
  assert.deepEqual(salesSummary([order("upi", "new", true), order("simulated", "new", false), order("upi", "cancelled", true)]), { count: 1, requested: 100, received: 100, top: [["Sev", 2]] });
});
