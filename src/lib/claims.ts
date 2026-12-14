import { ActionError } from "./errors.ts";
import type { Command } from "./schema.ts";

/** Claims that need evidence the platform does not have. Blocked in free text, whoever wrote it. */
const CLAIMS: [RegExp, string][] = [
  [/\borganic\b|जैविक/i, "organic"],
  [/\b(?:100\s*%|hundred percent)\s*(?:pure|natural|safe|veg\w*|cotton|silk|genuine|authentic|handmade)|\bpurest\b|\bpure (?:silk|cotton)\b|शुद्ध/i, "absolute purity"],
  [/\bcertified\b|\bcertification\b|\bISO\s*\d{3,}|silk mark|handloom mark|craft mark/i, "certification"],
  [/\bGI[\s-]*(?:tag\w*|certified|registered)\b|geographical indication/i, "GI tag"],
  [/\b(?:natural|vegetable|herbal|chemical[\s-]*free)[\s-]*(?:dyes?|colou?rs?|dyed)\b/i, "natural dyes"],
  [/\b(?:fssai|government|govt\.?|ministry)[\s-]*(?:approved|certified|verified|endorsed|recogni[sz]ed)\b/i, "official approval"],
  [/\bcures?\b|\bheals?\b|\btreats?\s+\w+|\bimmunity\b|\bdiabet\w+|\bweight[\s-]*loss\b|\bmedicinal\b|\bskin[\s-]*friendly\b/i, "health benefit"],
  [/\bsugar[\s-]*free\b|\bpreservative[\s-]*free\b|\bno preservatives\b|\bchemical[\s-]*free\b|\bgluten[\s-]*free\b|\beco[\s-]*friendly\b/i, "unproven product claim"],
  [/#\s*1\b|\bno\.?\s*1\b|\bnumber one\b|\bbest in (?:india|indore|the world|town|city)\b|\bworld'?s best\b/i, "ranking"],
  [/\bguaranteed?\b/i, "guarantee"],
];

export const findClaims = (text: string): string[] => CLAIMS.filter(([re]) => re.test(text)).map(([, label]) => label);

/** Every piece of free text a command would put in front of buyers. */
export function textsOf(command: Command): string[] {
  const values = command.type === "set_business"
    ? (["name", "description", "tagline", "headline", "story", "announcement", "address", "hours", "deliveryArea"] as const).map((k) => command.fields[k])
    : command.type === "add_product" ? [command.name, command.description, command.category]
    : command.type === "set_description" ? [command.description]
    : command.type === "set_name" ? [command.name]
    : command.type === "set_category" ? [command.category]
    : command.type === "set_faq" ? command.faq.flatMap((f) => [f.q, f.a]) : [];
  return values.filter((v): v is string => Boolean(v));
}

export function assertNoUnbackedClaims(command: Command) {
  const found = findClaims(textsOf(command).join(" \n "));
  if (found.length) throw new ActionError(`Blocked: this text makes a claim that needs evidence (${found.join(", ")}). Remove it and try again. Nothing changed.`);
}
