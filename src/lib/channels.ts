import type { Passport } from "./schema.ts";

export type Category = "Sell online" | "Market" | "Take payments" | "Government" | "Finance and banks";
export interface Need { label: string; met: boolean }
export interface Channel {
  id: string; name: string; category: Category; what: string; url: string; foodOnly?: boolean;
  pack?: "csv" | "ondc" | "whatsapp" | "social"; needs: (p: Passport) => Need[];
}

const has = (label: string, value: unknown): Need => ({ label, met: Boolean(value) });
const catalogue = (p: Passport) => has("Products with prices", p.products.length);
const photos = (p: Passport) => has("A photo for every product", p.products.length && p.products.every((x) => x.photo));
const basics = (p: Passport) => [has("Business name", p.business.name), has("City and state", p.business.city && p.business.state)];
const fssai = (p: Passport) => (p.business.kind === "food_manufacturer" ? [has("FSSAI number (self-declared)", p.business.fssaiNumber)] : []);

/**
 * Directory only. Needs are what this record can supply to get ready, not each service's official
 * eligibility list, which the owner must read on the service's own site.
 */
export const CHANNELS: Channel[] = [
  { id: "ondc", name: "ONDC (through a seller app)", category: "Sell online", what: "India's open commerce network. Sellers join through a seller network participant.", url: "https://www.ondc.org/", pack: "ondc", needs: (p) => [...basics(p), catalogue(p), photos(p), ...fssai(p)] },
  { id: "amazon", name: "Amazon India", category: "Sell online", what: "Marketplace seller account.", url: "https://sell.amazon.in/", pack: "csv", needs: (p) => [...basics(p), catalogue(p), photos(p), ...fssai(p)] },
  { id: "flipkart", name: "Flipkart", category: "Sell online", what: "Marketplace seller account.", url: "https://seller.flipkart.com/", pack: "csv", needs: (p) => [...basics(p), catalogue(p), photos(p), ...fssai(p)] },
  { id: "meesho", name: "Meesho", category: "Sell online", what: "Marketplace supplier account.", url: "https://supplier.meesho.com/", pack: "csv", needs: (p) => [...basics(p), catalogue(p), photos(p)] },
  { id: "zomato", name: "Zomato (food outlets)", category: "Sell online", what: "Partner listing for restaurants and food outlets.", url: "https://www.zomato.com/partner-with-us", foodOnly: true, pack: "csv", needs: (p) => [...basics(p), catalogue(p), ...fssai(p)] },
  { id: "swiggy", name: "Swiggy (food outlets)", category: "Sell online", what: "Partner listing for restaurants and food outlets.", url: "https://partner.swiggy.com/", foodOnly: true, pack: "csv", needs: (p) => [...basics(p), catalogue(p), ...fssai(p)] },
  { id: "whatsapp-business", name: "WhatsApp Business", category: "Market", what: "Business profile and catalogue.", url: "https://business.whatsapp.com/", pack: "whatsapp", needs: (p) => [...basics(p), has("WhatsApp number", p.business.whatsapp), catalogue(p)] },
  { id: "google-business", name: "Google Business Profile", category: "Market", what: "Appear on Search and Maps.", url: "https://business.google.com/", pack: "social", needs: (p) => [...basics(p), has("Short description", p.business.description)] },
  { id: "instagram", name: "Instagram", category: "Market", what: "Post your posters and captions.", url: "https://www.instagram.com/", pack: "social", needs: (p) => [...basics(p), photos(p)] },
  { id: "razorpay", name: "Payment gateway (example: Razorpay)", category: "Take payments", what: "Your own merchant account. This prototype does not connect to it.", url: "https://razorpay.com/", needs: (p) => [...basics(p), has("UPI ID", p.business.upiId)] },
  { id: "udyam", name: "Udyam registration", category: "Government", what: "Government MSME registration. Apply only on the official portal.", url: "https://udyamregistration.gov.in/", needs: (p) => [...basics(p), has("Owner name", p.business.ownerName)] },
  { id: "fssai", name: "FSSAI (FoSCoS)", category: "Government", what: "Food business registration and licences.", url: "https://foscos.fssai.gov.in/", foodOnly: true, needs: (p) => [...basics(p), has("Turnover answered", p.business.turnoverRupees !== undefined)] },
  { id: "gst", name: "GST portal", category: "Government", what: "Registration, enrolment and returns.", url: "https://www.gst.gov.in/", needs: (p) => [...basics(p), has("Turnover answered", p.business.turnoverRupees !== undefined)] },
  { id: "team", name: "MSME TEAM (ONDC support)", category: "Government", what: "Government support for micro and small enterprises joining ONDC.", url: "https://team.msme.gov.in/", needs: (p) => [...basics(p), catalogue(p)] },
  { id: "gem", name: "Government e-Marketplace (GeM)", category: "Government", what: "Selling to government buyers.", url: "https://gem.gov.in/", needs: (p) => [...basics(p), catalogue(p)] },
  { id: "trademark", name: "IP India (trademarks)", category: "Government", what: "Search and apply to protect your brand name.", url: "https://ipindia.gov.in/", needs: (p) => [has("Business name", p.business.name)] },
  { id: "jansamarth", name: "JanSamarth", category: "Finance and banks", what: "Government portal for credit-linked schemes and lenders.", url: "https://www.jansamarth.in/", needs: (p) => [...basics(p), has("Turnover answered", p.business.turnoverRupees !== undefined)] },
  { id: "mudra", name: "MUDRA", category: "Finance and banks", what: "Information on loans for micro enterprises through lenders.", url: "https://www.mudra.org.in/", needs: basics },
  { id: "cgtmse", name: "CGTMSE", category: "Finance and banks", what: "Credit guarantee scheme used by lenders for micro and small enterprises.", url: "https://www.cgtmse.in/", needs: basics },
];

export const channelsFor = (p: Passport) =>
  CHANNELS.filter((c) => !c.foodOnly || p.business.kind === "food_manufacturer")
    .map(({ needs, ...c }) => ({ ...c, needs: needs(p) }));
