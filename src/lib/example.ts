import { apply, toPublicRecord } from "./actions.ts";
import { DEMO_FILES, demoCommands } from "./demo.ts";
import type { PublicRecord } from "./schema.ts";

/** The demo shop as a read-only record that points at the sample pictures shipped with the app. */
export function exampleRecord(template?: PublicRecord["business"]["template"], colour?: PublicRecord["business"]["theme"]): PublicRecord {
  // Records only accept uploaded-media addresses, so build with stand-ins and swap in the sample files.
  const standIn = (i: number) => `/media/shop-0000000000/${i.toString(16).padStart(64, "0")}.jpg`;
  const media = Object.fromEntries(DEMO_FILES.map((name, i) => [name, standIn(i)]));
  const ids = Array.from({ length: 6 }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`);
  const { passport } = apply({ business: {}, products: [] }, demoCommands(media, ids));
  const json = DEMO_FILES.reduce((text, name) => text.replaceAll(media[name], `/demo/${name}.jpg`), JSON.stringify(passport));
  const record = toPublicRecord("shop-0000000000", 1, JSON.parse(json), "2026-11-30T00:00:00.000Z");
  return { ...record, business: { ...record.business, ...(template ? { template } : {}), ...(colour ? { theme: colour } : {}) } };
}
