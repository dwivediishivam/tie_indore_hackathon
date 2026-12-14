import type { Passport } from "./schema.ts";

export type Category = "AI services" | "Sell online" | "Marketing" | "Payments" | "Delivery" | "Government" | "Finance and banks" | "Accounting";
export const CATEGORIES: Category[] = ["AI services", "Sell online", "Marketing", "Payments", "Delivery", "Government", "Finance and banks", "Accounting"];
export interface Need { label: string; met: boolean }
export interface Channel {
  id: string; name: string; category: Category; what: string; url: string;
  only?: "food_manufacturer" | "handicraft_textile";
  /** Built by Vyapar Setu itself, not a partner: no outside site, eligibility list or application to track. */
  own?: true;
  /** What a real connection would send, shown to the owner. */
  shares: string[];
  pack?: "csv" | "ondc" | "whatsapp" | "social";
  needs: (p: Passport) => Need[];
}

const has = (label: string, value: unknown): Need => ({ label, met: Boolean(value) });
const catalogue = (p: Passport) => has("Products with prices", p.products.length);
const photos = (p: Passport) => has("A photo for every product", p.products.length && p.products.every((x) => x.photo));
const basics = (p: Passport) => [has("Business name", p.business.name), has("Town and state", p.business.city && p.business.state)];
const fssai = (p: Passport) => (p.business.kind === "food_manufacturer" ? [has("FSSAI number (self-declared)", p.business.fssaiNumber)] : []);
const shop = (p: Passport) => [...basics(p), catalogue(p), photos(p), ...fssai(p)];
const turnover = (p: Passport) => [...basics(p), has("Yearly turnover answered", p.business.turnoverRupees !== undefined)];
const owner = (p: Passport) => [...basics(p), has("Owner name", p.business.ownerName)];
const contact = (p: Passport) => [...basics(p), has("WhatsApp number", p.business.whatsapp)];

const CATALOGUE = ["Business name and town", "Products, prices and pack sizes", "Product pictures"];
const PROFILE = ["Business name, owner and address", "Business type and your declared answers"];
const ORDERS = ["Order reference, items and amount"];

/**
 * Nothing here talks to these services yet. Needs are what this record can supply to get ready,
 * not each service's official eligibility list, which the owner must read on the service's own site.
 */
export const CHANNELS: Channel[] = [
  {
    id: "website-assistant", name: "Setu Website Assistant", category: "AI services", own: true, url: "",
    what: "An AI assistant on your website that chats with buyers in Hindi, English and other Indian languages. It answers questions about your products, prices, stock and ordering from your shop record, and hands anything else to you on WhatsApp.",
    shares: ["Your products, prices, stock and questions and answers", "Buyers' questions, kept for you to read"],
    needs: (p) => [catalogue(p), has("Questions and answers on your website", p.faq?.length), has("WhatsApp number", p.business.whatsapp)],
  },
  {
    id: "call-assistant", name: "Setu Call Assistant", category: "AI services", own: true, url: "",
    what: "A phone number your customers can call at any hour. An AI voice assistant answers in the caller's language, tells them about your products and prices, notes their order and sends it to you on WhatsApp.",
    shares: ["Your products, prices and opening hours", "Callers' numbers and order requests, sent only to you"],
    needs: (p) => [catalogue(p), has("Opening hours", p.business.hours), has("WhatsApp number", p.business.whatsapp)],
  },
  {
    id: "photo-generator", name: "Setu AI Photo Generator", category: "AI services", own: true, url: "",
    what: "Makes professional product photos from one phone picture: clean studio shots, festive and lifestyle scenes in Indian settings, and ready images for posts and banners.",
    shares: ["Your product photos and names"],
    needs: (p) => [catalogue(p), photos(p)],
  },
  {
    id: "video-generator", name: "Setu AI Video Generator", category: "AI services", own: true, url: "",
    what: "Turns your product photos into short videos for Instagram Reels, WhatsApp Status and YouTube Shorts, with captions in Hindi, Hinglish or English.",
    shares: ["Your product photos, names and prices"],
    needs: (p) => [catalogue(p), photos(p)],
  },
  {
    id: "global-number", name: "Setu Global Number", category: "AI services", own: true, url: "",
    what: "An international phone number for your shop, so buyers abroad can call you without international charges on their side. Calls ring your phone, or the Call Assistant when you are busy.",
    shares: ["Your business name and WhatsApp number"],
    needs: (p) => [...basics(p), has("WhatsApp number", p.business.whatsapp)],
  },
  { id: "ondc", name: "ONDC", category: "Sell online", what: "India's open commerce network, joined through a seller app.", url: "https://www.ondc.org/", pack: "ondc", shares: CATALOGUE, needs: shop },
  { id: "indiahandmade", name: "IndiaHandmade", category: "Sell online", what: "Government-backed marketplace for handloom and handicraft sellers.", url: "https://www.indiahandmade.com/", only: "handicraft_textile", pack: "csv", shares: CATALOGUE, needs: shop },
  { id: "amazon", name: "Amazon India", category: "Sell online", what: "Marketplace seller account. On the owner's laptop, Setu reads and updates Seller Central from chat: say “Mera Amazon store jodo”.", url: "https://sell.amazon.in/", pack: "csv", shares: CATALOGUE, needs: shop },
  { id: "flipkart", name: "Flipkart", category: "Sell online", what: "Marketplace seller account.", url: "https://seller.flipkart.com/", pack: "csv", shares: CATALOGUE, needs: shop },
  { id: "meesho", name: "Meesho", category: "Sell online", what: "Marketplace supplier account.", url: "https://supplier.meesho.com/", pack: "csv", shares: CATALOGUE, needs: shop },
  { id: "myntra", name: "Myntra", category: "Sell online", what: "Fashion marketplace.", url: "https://www.myntra.com/", only: "handicraft_textile", pack: "csv", shares: CATALOGUE, needs: shop },
  { id: "jiomart", name: "JioMart", category: "Sell online", what: "Online marketplace.", url: "https://www.jiomart.com/", pack: "csv", shares: CATALOGUE, needs: shop },
  { id: "etsy", name: "Etsy", category: "Sell online", what: "Global marketplace for handmade goods.", url: "https://www.etsy.com/", only: "handicraft_textile", pack: "csv", shares: CATALOGUE, needs: shop },
  { id: "zomato", name: "Zomato", category: "Sell online", what: "Partner listing for food outlets.", url: "https://www.zomato.com/partner-with-us", only: "food_manufacturer", pack: "csv", shares: CATALOGUE, needs: shop },
  { id: "swiggy", name: "Swiggy", category: "Sell online", what: "Partner listing for food outlets.", url: "https://partner.swiggy.com/", only: "food_manufacturer", pack: "csv", shares: CATALOGUE, needs: shop },

  { id: "whatsapp-business", name: "WhatsApp Business", category: "Marketing", what: "Business profile, catalogue and broadcasts.", url: "https://business.whatsapp.com/", pack: "whatsapp", shares: CATALOGUE, needs: (p) => [...contact(p), catalogue(p)] },
  { id: "google-business", name: "Google Business Profile", category: "Marketing", what: "Appear on Google Search and Maps.", url: "https://business.google.com/", pack: "social", shares: ["Business name, address and hours", "Website link"], needs: (p) => [...basics(p), has("Address", p.business.address), has("Opening hours", p.business.hours)] },
  { id: "meta", name: "Instagram and Facebook", category: "Marketing", what: "Post and promote through Meta Business.", url: "https://business.facebook.com/", pack: "social", shares: ["Posters, captions and website link"], needs: (p) => [...basics(p), photos(p)] },
  { id: "google-ads", name: "Google Ads", category: "Marketing", what: "Paid search and local ads.", url: "https://ads.google.com/", shares: ["Website link and headline"], needs: (p) => [...basics(p), has("Website headline", p.business.headline)] },
  { id: "youtube", name: "YouTube", category: "Marketing", what: "Share craft and product videos.", url: "https://www.youtube.com/", shares: ["Channel name and website link"], needs: basics },
  { id: "mailchimp", name: "Mailchimp", category: "Marketing", what: "Email newsletters.", url: "https://mailchimp.com/", shares: ["Product highlights and website link"], needs: (p) => [...basics(p), catalogue(p)] },

  { id: "upi", name: "UPI (your own ID)", category: "Payments", what: "Buyers pay your UPI ID directly. Works today through a UPI link.", url: "https://www.npci.org.in/what-we-do/upi/product-overview", shares: ["Your UPI ID and the order amount"], needs: (p) => [has("UPI ID", p.business.upiId)] },
  { id: "dodo", name: "Dodo Payments", category: "Payments", what: "Card and UPI checkout on your website, in test mode for this demo. Ask in chat about online payments, refunds and revenue.", url: "https://dodopayments.com/", shares: ["Each order's total and order number"], needs: (p) => [catalogue(p)] },
  { id: "razorpay", name: "Razorpay", category: "Payments", what: "Your own merchant account. A payment page link works today.", url: "https://razorpay.com/", shares: ORDERS, needs: (p) => [...owner(p), has("Payment page link", p.business.paymentLink)] },
  { id: "cashfree", name: "Cashfree", category: "Payments", what: "Your own merchant account.", url: "https://www.cashfree.com/", shares: ORDERS, needs: owner },
  { id: "paytm", name: "Paytm for Business", category: "Payments", what: "Your own merchant account.", url: "https://paytm.com/business", shares: ORDERS, needs: owner },
  { id: "phonepe", name: "PhonePe Payment Gateway", category: "Payments", what: "Your own merchant account.", url: "https://www.phonepe.com/business-solutions/payment-gateway/", shares: ORDERS, needs: owner },

  { id: "indiapost", name: "India Post", category: "Delivery", what: "Parcel delivery, including to villages.", url: "https://www.indiapost.gov.in/", shares: ["Pickup address and parcel details"], needs: (p) => [...contact(p), has("Address", p.business.address)] },
  { id: "delhivery", name: "Delhivery", category: "Delivery", what: "Courier partner.", url: "https://www.delhivery.com/", shares: ["Pickup address and parcel details"], needs: (p) => [...contact(p), has("Address", p.business.address)] },
  { id: "shiprocket", name: "Shiprocket", category: "Delivery", what: "Courier aggregator.", url: "https://www.shiprocket.in/", shares: ["Pickup address and parcel details"], needs: (p) => [...contact(p), has("Address", p.business.address)] },

  { id: "udyam", name: "Udyam registration", category: "Government", what: "Government MSME registration. Apply only on the official portal.", url: "https://udyamregistration.gov.in/", shares: PROFILE, needs: owner },
  { id: "gst", name: "GST portal", category: "Government", what: "Registration, enrolment and returns.", url: "https://www.gst.gov.in/", shares: PROFILE, needs: turnover },
  { id: "fssai", name: "FSSAI (FoSCoS)", category: "Government", what: "Food business registration and licences.", url: "https://foscos.fssai.gov.in/", only: "food_manufacturer", shares: PROFILE, needs: turnover },
  { id: "odop", name: "One District One Product", category: "Government", what: "Government listing of each district's speciality products.", url: "https://www.india.gov.in/explore-india/odop", only: "handicraft_textile", shares: PROFILE, needs: basics },
  { id: "handlooms", name: "Development Commissioner (Handlooms)", category: "Government", what: "Schemes and information for handloom workers.", url: "https://handlooms.nic.in/", only: "handicraft_textile", shares: PROFILE, needs: owner },
  { id: "vishwakarma", name: "PM Vishwakarma", category: "Government", what: "Scheme for artisans in listed traditional trades. Check whether your trade is covered.", url: "https://pmvishwakarma.gov.in/", only: "handicraft_textile", shares: PROFILE, needs: owner },
  { id: "team", name: "MSME TEAM (ONDC support)", category: "Government", what: "Government support for micro and small enterprises joining ONDC.", url: "https://team.msme.gov.in/", shares: PROFILE, needs: (p) => [...basics(p), catalogue(p)] },
  { id: "gem", name: "Government e-Marketplace (GeM)", category: "Government", what: "Selling to government buyers.", url: "https://gem.gov.in/", shares: CATALOGUE, needs: (p) => [...owner(p), catalogue(p)] },
  { id: "trademark", name: "IP India (trademarks and GI)", category: "Government", what: "Protect your brand name and read about geographical indications.", url: "https://ipindia.gov.in/", shares: ["Brand name"], needs: (p) => [has("Business name", p.business.name)] },

  { id: "jansamarth", name: "JanSamarth", category: "Finance and banks", what: "Government portal for credit-linked schemes and lenders.", url: "https://www.jansamarth.in/", shares: PROFILE, needs: turnover },
  { id: "mudra", name: "MUDRA", category: "Finance and banks", what: "Loans for micro enterprises through lenders.", url: "https://www.mudra.org.in/", shares: PROFILE, needs: owner },
  { id: "cgtmse", name: "CGTMSE", category: "Finance and banks", what: "Credit guarantee scheme used by lenders.", url: "https://www.cgtmse.in/", shares: PROFILE, needs: basics },
  { id: "sidbi", name: "SIDBI", category: "Finance and banks", what: "Development bank for small enterprises.", url: "https://www.sidbi.in/", shares: PROFILE, needs: turnover },
  { id: "sbi", name: "State Bank of India", category: "Finance and banks", what: "Business accounts and MSME loans.", url: "https://www.sbi.co.in/", shares: PROFILE, needs: turnover },
  { id: "bob", name: "Bank of Baroda", category: "Finance and banks", what: "Business accounts and MSME loans.", url: "https://www.bankofbaroda.in/", shares: PROFILE, needs: turnover },

  { id: "tally", name: "Tally", category: "Accounting", what: "Accounting software. Import the order sheet.", url: "https://www.tallysolutions.com/", shares: ORDERS, needs: basics },
];

export const channelsFor = (p: Passport) =>
  CHANNELS.filter((c) => !c.only || p.business.kind === c.only)
    .map(({ needs, ...c }) => ({ ...c, needs: needs(p) }));
