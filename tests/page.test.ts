import { test } from "node:test";
import assert from "node:assert/strict";
import { extractPage, fillPage, framePage, pagePrompt, pageProblems } from "../src/lib/page.ts";
import type { PublicRecord } from "../src/lib/schema.ts";

const PAGE = `<!doctype html><html><head><title>{{shop.name}}</title></head><body>
<header><button data-setu-bag>Bag <span data-setu-count>0</span></button></header>
<!--setu:if shop.story--><section id="story">{{shop.story}}</section><!--/setu:if shop.story-->
<!--setu:if products--><ul><!--setu:products--><li><img src="{{product.photo}}" alt="{{product.name}}">{{product.name}} {{product.price}}<!--setu:if product.soldout--> sold out<!--/setu:if product.soldout--><button data-setu-add="{{product.id}}">Add</button></li><!--/setu:products--></ul><!--/setu:if products-->
<p>{{shop.unknown}}</p></body></html>`;

const shop = (products: PublicRecord["products"], story?: string) =>
  ({ business: { name: `Servey <b>`, story }, products, faq: [] }) as unknown as PublicRecord;

test("a page needs the product block, add buttons, a bag button and a whole document", () => {
  assert.deepEqual(pageProblems(PAGE), []);
  assert.equal(extractPage("Here it is:\n```html\n" + PAGE + "\n```"), PAGE);
  assert.equal(extractPage(PAGE.slice(0, 200)), null);
  assert.match(pageProblems(PAGE.replace('data-setu-add="{{product.id}}"', "")).join(), /data-setu-add/);
  assert.match(pageProblems(PAGE.replace("data-setu-bag", "")).join(), /data-setu-bag/);
  assert.match(pageProblems(PAGE.replace("<!--/setu:if shop.story-->", "")).join(), /matching/);
});

test("filling a page repeats products, hides empty sections and escapes shop text", () => {
  const products = [
    { id: "p1", name: "Pro", price: 1250, unit: "month", inStock: true },
    { id: "p2", name: "Team", price: 2900, unit: "month", inStock: false },
  ] as PublicRecord["products"];
  const html = fillPage(PAGE, shop(products));
  assert.match(html, /<title>Servey &lt;b&gt;<\/title>/);
  assert.match(html, /Pro ₹1,250<button data-setu-add="p1">/);
  assert.match(html, /Team ₹2,900 sold out<button data-setu-add="p2" data-setu-soldout>/);
  assert.doesNotMatch(html, /id="story"|\{\{|setu:if/);
  assert.match(html, /src="data:image\/svg\+xml,/);
  assert.doesNotMatch(fillPage(PAGE, shop([])), /<ul>/);
  assert.match(fillPage(PAGE, shop([], "Made in Indore")), /<section id="story">Made in Indore<\/section>/);
});

test("the framed page gets a no-network policy and the bag bridge, and loses its own meta redirects", () => {
  const framed = framePage(PAGE.replace("<head>", '<head><meta http-equiv="refresh" content="0;url=https://evil.test">'), "https://shop.test");
  assert.match(framed, /<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https:\/\/shop.test/);
  assert.doesNotMatch(framed, /evil\.test/);
  assert.match(framed, /setu:"add"[\s\S]*<\/body><\/html>$/);
  assert.match(framed, /\[data-setu-soldout\]\{display:none!important\}/);
});

test("a redesign note reworks the current page, and the brief never carries private contact details", () => {
  const passport = { business: { name: "Servey", whatsapp: "9711878436", upiId: "me@upi" }, products: [] } as never;
  const fresh = pagePrompt(passport, "");
  assert.doesNotMatch(fresh.system, /THE CURRENT PAGE|9711878436|me@upi/);
  assert.match(pagePrompt(passport, "make it blue", [], PAGE).system, /THE CURRENT PAGE[\s\S]*data-setu-bag/);
});
