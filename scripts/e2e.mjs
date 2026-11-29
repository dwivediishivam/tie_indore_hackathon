// End-to-end check against a running server: node scripts/e2e.mjs http://localhost:3210
import assert from "node:assert/strict";
const base = process.argv[2] ?? "http://localhost:3000";
const client = () => {
  let cookie = "";
  return async (path, payload, headers = {}) => {
    const res = await fetch(base + path, {
      method: payload === undefined ? "GET" : "POST",
      headers: { ...(payload === undefined ? {} : { "Content-Type": "application/json" }), cookie, ...headers },
      body: payload === undefined ? undefined : JSON.stringify(payload),
    });
    cookie = res.headers.getSetCookie()[0]?.split(";")[0] ?? cookie;
    const text = await res.text();
    let json; try { json = JSON.parse(text); } catch { json = null; }
    return { status: res.status, json, text };
  };
};
let passed = 0;
const check = (name, condition) => { assert.ok(condition, name); passed++; console.log("ok  " + name); };

const owner = client(), other = client(), anon = client();
await owner("/api/workspace"); await other("/api/workspace");
const approve = async () => {
  const { json } = await owner("/api/workspace");
  return (await owner("/api/decision", { proposalId: json.pending.id, approved: true })).json;
};
const say = async (message) => (await owner("/api/chat", { message })).json;

for (const m of ["Mera Indore mein namkeen ka business hai, online bechna hai", "Business name is Sample Malwa Namkeen. WhatsApp 9711878436",
  "Add Ratlami Sev 100 rupees per 500g", "Khatta Meetha Mixture add karo ₹90 400g"]) {
  const v = await say(m);
  check(`preview only: ${m}`, v.pending);
  await approve();
}
let ws = await say("publish"); check("nothing public before approval", ws.published === null);
ws = await approve(); check("publish signs a record", ws.published?.signature);
const slug = ws.slug, oldRecord = ws.published;
check("storefront renders", (await anon(`/s/${slug}`)).text.includes("Sample Malwa Namkeen"));

ws = await say("Ratlami sev ka price 120 karo");
check("price unchanged until approved", ws.published.record.products[0].price === 100);
const pid = ws.pending.id;
check("another user cannot approve", (await other("/api/decision", { proposalId: pid, approved: true })).status === 409);
check("no session cannot approve", (await anon("/api/decision", { proposalId: pid, approved: true })).status === 401);
check("forged cookie rejected", (await anon("/api/chat", { message: "publish" }, { cookie: "setu_session=00000000-0000-0000-0000-000000000000.x" })).status === 401);
check("cross-site write blocked", (await owner("/api/decision", { proposalId: pid, approved: true }, { origin: "https://evil.example" })).status === 403);
ws = await approve();
check("approved price updates record", ws.published.record.products[0].price === 120);
check("storefront shows new price", (await anon(`/s/${slug}`)).text.includes("120"));
check("all exports show new price", ws.exports.whatsapp.includes("₹120") && ws.exports.social.includes("₹120") && ws.exports.ondc.includes("120.00") && ws.exports.csv.includes('"120"'));
check("replayed approval rejected", (await owner("/api/decision", { proposalId: pid, approved: true })).status === 409);
check("ledger intact", ws.ledgerBrokenAt === null);

check("current record passes", (await anon("/api/verify", ws.published)).json.current === true);
const stale = (await anon("/api/verify", oldRecord)).json;
check("old record is genuine but outdated", stale.valid === true && stale.current === false);
const bad = structuredClone(ws.published); bad.record.products[0].price = 1;
check("tampered record fails", (await anon("/api/verify", bad)).json.valid === false);

const order = { slug, version: ws.version, method: "simulated", items: [{ productId: ws.published.record.products[0].id, qty: 2, price: 1 }] };
check("buyer-supplied price ignored", (await anon("/api/orders", order)).json.total === 240);
const wa = (await anon("/api/orders", { ...order, method: "whatsapp" })).json;
check("WhatsApp order goes to the seller number with the server total", wa.whatsapp.startsWith("https://wa.me/919711878436?text=") && decodeURIComponent(wa.whatsapp).includes("Total: ₹240"));
check("UPI refused until the seller adds an ID", (await anon("/api/orders", { ...order, method: "upi" })).status === 409);
check("stale-version order rejected", (await anon("/api/orders", { ...order, version: 1 })).status === 409);
check("negative quantity rejected", (await anon("/api/orders", { ...order, items: [{ productId: "x", qty: -1 }] })).status === 400);
await owner("/api/propose", { commands: [{ type: "set_business", fields: { upiId: "sampleshop@examplebank" } }] });
ws = await approve();
const upi = (await anon("/api/orders", { ...order, version: ws.version, method: "upi" })).json;
check("UPI link pays the seller the server total", new URL(upi.upi).searchParams.get("pa") === "sampleshop@examplebank" && new URL(upi.upi).searchParams.get("am") === "240.00");

check("payment page refused until added", (await anon("/api/orders", { ...order, version: ws.version, method: "link" })).status === 409);
check("unknown payment site rejected", (await owner("/api/propose", { commands: [{ type: "set_business", fields: { paymentLink: "https://evil.example/pay" } }] })).status === 400);
await owner("/api/propose", { commands: [{ type: "set_business", fields: { paymentLink: "https://razorpay.me/@sampleshop", address: "</script><script>alert(1)</script> Sample Road", hours: "10 am to 8 pm", deliveryArea: "Indore city" } }] });
ws = await approve();
const paid = (await anon("/api/orders", { ...order, version: ws.version, method: "link" })).json;
check("payment page link comes from the signed record", paid.payLink === "https://razorpay.me/@sampleshop" && paid.total === 240);
const site = (await anon(`/s/${slug}`)).text;
check("store has about, hours and delivery sections", ["id=\"about\"", "id=\"visit\"", "10 am to 8 pm", "Indore city"].every((x) => site.includes(x)));
check("seller text cannot break out of page data", !site.includes("<script>alert(1)"));
check("store has its own title and search data", site.includes("<title>Sample Malwa Namkeen, Indore</title>") && site.includes("application/ld+json"));
check("print page loads", (await anon("/studio/print?doc=profile")).status === 200);
check("AI images need a session", (await anon("/api/image", { style: "festive" })).status === 401);
check("free-text image prompts rejected", (await owner("/api/image", { style: "draw a famous person" })).status === 400);
if ((await owner("/api/workspace")).json.imageModel) {
  const art = await owner("/api/image", { style: "festive" });
  check("live AI banner image returned", art.status === 200 && art.json.image.startsWith("data:image/jpeg;base64,"));
} else console.log("--  AI image check skipped: not connected");
await owner("/api/propose", { commands: [{ type: "set_banner", banner: "data:image/jpeg;base64,/9j/4AAQSkZJRg==" }] });
ws = await approve();
check("banner is part of the signed record", ws.published.record.banner?.startsWith("data:image/jpeg") && (await anon(`/s/${slug}`)).text.includes("decorative illustration"));
ws = (await owner("/api/workspace")).json;
const target = ws.orders.find((o) => o.method === "upi");
check("new orders are never marked paid", ws.orders.every((o) => !o.paid));
check("another user cannot change an order", (await other("/api/order-status", { orderId: target.id, paid: true })).status === 409);
ws = (await owner("/api/order-status", { orderId: target.id, status: "accepted", paid: true })).json;
check("owner updates own order", ws.orders.find((o) => o.id === target.id).paid === true);
ws = (await owner("/api/progress", { channelId: "udyam", value: "applied" })).json;
check("progress note saved privately", ws.progress.udyam === "applied" && !(await anon(`/api/record/${slug}`)).text.includes("applied"));
check("unknown channel rejected", (await owner("/api/progress", { channelId: "__proto__", value: "done" })).status === 400);
const blocked = await owner("/api/propose", { commands: [{ type: "set_business", fields: { tagline: "100% pure organic" } }] });
check("unproven claim blocked", blocked.status === 409 && /Blocked/.test(blocked.json.error));

check("path traversal slug is 404", (await anon("/api/record/..%2F..%2Fkeys")).status === 404);
check("script URL as photo rejected", (await owner("/api/propose", { commands: [{ type: "set_photo", productId: ws.passport.products[0].id, photo: "javascript:alert(1)" }] })).status === 400);
check("other workspace is empty", (await other("/api/workspace")).json.passport.products.length === 0);

if (ws.model) {
  const before = ws.published.record.products[0].price;
  let v = await say("Ratlami Sev now costs 160");
  check("live AI drafts a preview for phrasing the rules miss", v.pending?.preview[0].after === "₹160" && /drafted by AI/.test(v.chat.at(-1).text));
  check("AI draft changes nothing before approval", v.published.record.products[0].price === before);
  await owner("/api/decision", { proposalId: v.pending.id, approved: false });
  const d = await owner("/api/draft", { kind: "tagline" });
  check("live AI wording draft", d.status === 200 && d.json.options.length > 0);
  check("AI drafts need a session", (await anon("/api/draft", { kind: "tagline" })).status === 401);
} else console.log("--  AI checks skipped: no model connected");

const recovery = (await owner("/api/session", { action: "key" })).json.key;
const device = client();
check("bad recovery key rejected", (await device("/api/session", { action: "restore", key: recovery.slice(0, -2) + "xx" })).status === 403);
await device("/api/session", { action: "restore", key: recovery });
check("recovery key restores the workspace", (await device("/api/workspace")).json.slug === slug);
check("delete needs explicit confirmation", (await owner("/api/session", { action: "delete", confirm: "yes" })).status === 400);
await owner("/api/session", { action: "delete", confirm: "DELETE" });
check("deleted store is gone", (await anon(`/api/record/${slug}`)).status === 404);
check("old recovery key stops working", (await client()("/api/session", { action: "restore", key: recovery })).status === 403);
console.log(`\n${passed} end-to-end checks passed`);
