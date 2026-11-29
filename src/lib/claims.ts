import { ActionError } from "./errors.ts";
import type { Command } from "./schema.ts";

/** Claims that need evidence the platform does not have. Blocked in free text, whoever wrote it. */
const CLAIMS: [RegExp, string][] = [
  [/\borganic\b|जैविक/i, "organic"],
  [/\b(?:100\s*%|hundred percent)\s*(?:pure|natural|safe|veg\w*)|\bpurest\b|शुद्ध/i, "absolute purity"],
  [/\bcertified\b|\bcertification\b|\bISO\s*\d{3,}/i, "certification"],
  [/\b(?:fssai|government|govt\.?|ministry)[\s-]*(?:approved|certified|verified|endorsed|recogni[sz]ed)\b/i, "official approval"],
  [/\bcures?\b|\bheals?\b|\btreats?\s+\w+|\bimmunity\b|\bdiabet\w+|\bweight[\s-]*loss\b|\bmedicinal\b/i, "health benefit"],
  [/\bsugar[\s-]*free\b|\bpreservative[\s-]*free\b|\bno preservatives\b|\bchemical[\s-]*free\b|\bgluten[\s-]*free\b/i, "ingredient-free claim"],
  [/#\s*1\b|\bno\.?\s*1\b|\bnumber one\b|\bbest in (?:india|indore|the world|town|city)\b|\bworld'?s best\b/i, "ranking"],
  [/\bguaranteed?\b/i, "guarantee"],
];

export const findClaims = (text: string): string[] => CLAIMS.filter(([re]) => re.test(text)).map(([, label]) => label);

export function assertNoUnbackedClaims(command: Command) {
  const texts = command.type === "set_business" ? [command.fields.name, command.fields.description, command.fields.tagline, command.fields.address, command.fields.hours, command.fields.deliveryArea]
    : command.type === "add_product" ? [command.name]
    : command.type === "set_description" ? [command.description] : [];
  const found = findClaims(texts.filter(Boolean).join(" \n "));
  if (found.length) throw new ActionError(`Blocked: this text makes a claim that needs evidence (${found.join(", ")}). Remove it and try again. Nothing changed.`);
}
