import type { Business } from "./schema.ts";

export const RULES_REVIEWED = "30 November 2026";

export type RuleStatus = "have" | "action" | "optional" | "confirm";
export interface ChecklistItem { id: string; title: string; status: RuleStatus; why: string; source: { label: string; url: string } }

const CRORE = 1e7;
const FSSAI_ORDER = { label: "FSSAI order of 13 March 2026 (revised thresholds)", url: "https://www.fssai.gov.in/upload/advisories/2026/03/69b4054bb6cd6Order%20dated%2013thMarch2026_Revised%20Turnover%20threshold.pdf" };
const GST_34 = { label: "Notification 34/2023-Central Tax", url: "https://gstcouncil.gov.in/sites/default/files/2024-05/gst-ct-34-2023.pdf" };

/** Fixed rules, not model output. Anything the answers cannot settle is "confirm". */
export function checklist(b: Business): ChecklistItem[] {
  const items: ChecklistItem[] = [];
  const t = b.turnoverRupees;

  if (b.kind === "food_manufacturer") {
    const tier = t === undefined ? null : t <= 1.5 * CRORE ? "FSSAI Registration" : t <= 50 * CRORE ? "FSSAI State Licence" : "FSSAI Central Licence";
    items.push({
      id: "fssai", title: tier ?? "FSSAI registration or licence",
      status: b.fssaiNumber ? "confirm" : tier ? "action" : "confirm",
      why: (b.fssaiNumber ? "You entered a number. It has not been checked with FSSAI; confirm its category and validity. " : "")
        + (tier ? "Based on your declared turnover, for general food manufacturing such as ready-to-eat savouries. Dairy, meat, fish, vegetable oil and several other categories have separate rules."
          : "Add your yearly turnover to see the tier."),
      source: FSSAI_ORDER,
    });
    items.push({
      id: "fssai-ecom", title: "FSSAI rules for selling online", status: "confirm",
      why: "FSSAI lists e-commerce as its own business type needing a Central Licence. Whether that applies to a maker selling its own food online must be confirmed with FSSAI or an adviser.",
      source: { label: "FoSCoS kind-of-business eligibility (April 2026)", url: "https://foscos.fssai.gov.in/assets/docs/Revised_2ndApril2026KindofBusinessEligibility.pdf" },
    });
  } else if (b.kind === "handicraft_textile") {
    items.push({ id: "gi", title: "Using a GI name such as Bagh Print", status: "confirm",
      why: "Bagh Prints of Madhya Pradesh is a registered geographical indication. Confirm whether you must be listed as an authorised user before you present goods as GI products. This platform blocks GI-tag claims because it cannot check them.",
      source: { label: "IP India (Geographical Indications Registry)", url: "https://ipindia.gov.in/" } });
    items.push({ id: "odop", title: "District speciality support (ODOP)", status: "optional",
      why: "Bagh prints appear in the government's One District One Product listing for Dhar. Ask your District Industries Centre what support applies to you.",
      source: { label: "ODOP listing on india.gov.in", url: "https://www.india.gov.in/explore-india/odop/details/bagh-prints-of-madhya-pradesh" } });
  } else if (!b.kind) {
    items.push({ id: "kind", title: "Tell us what you make or sell", status: "confirm", why: "Licence rules depend on the business type.", source: FSSAI_ORDER });
  }

  if (b.gstin) {
    items.push({ id: "gst", title: "GST registration", status: "confirm", why: "You entered a GSTIN. It has not been checked on the GST portal.", source: { label: "GST portal", url: "https://www.gst.gov.in/" } });
  } else if (b.sellsOnMarketplaces === true && b.sellsOutsideState === true) {
    items.push({ id: "gst", title: "GST registration likely needed", status: "action", why: "The e-commerce enrolment route does not allow supplying goods to another state.", source: GST_34 });
  } else if (b.sellsOnMarketplaces === true) {
    items.push({ id: "gst", title: "GST: registration or e-commerce enrolment", status: "confirm", why: "Selling goods through an e-commerce operator without GST registration needs an enrolment number and several conditions, including PAN, one state only, no inter-state supply and turnover within the registration limit.", source: GST_34 });
  } else {
    items.push({ id: "gst", title: "GST position", status: "confirm", why: "Depends on turnover, goods, state and how you sell. Tell us whether you use e-commerce platforms or sell outside your state.", source: { label: "GST portal", url: "https://www.gst.gov.in/" } });
  }

  if (b.prepackaged !== false) {
    items.push({ id: "labels", title: "Labels and online declarations for pre-packed goods", status: "confirm", why: "Pre-packed goods carry declaration rules under Legal Metrology, and food has FSSAI labelling rules. Check your pack and listing.", source: { label: "Department of Consumer Affairs", url: "https://consumeraffairs.gov.in/" } });
  }
  items.push({ id: "udyam", title: "Udyam (MSME) registration", status: "optional", why: "A free government registration that many MSME schemes ask for. Apply only on the official portal.", source: { label: "Udyam portal", url: "https://udyamregistration.gov.in/" } });
  items.push({ id: "team", title: "Support for joining ONDC (MSME TEAM)", status: "optional", why: "A government initiative for micro and small enterprises. Check current eligibility on its portal.", source: { label: "MSME TEAM portal", url: "https://team.msme.gov.in/" } });
  return items;
}
