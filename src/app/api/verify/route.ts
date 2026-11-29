import { z } from "zod";
import { publicKeyOf, verifyRecord } from "@/lib/signing";
import type { SignedRecord } from "@/lib/schema";
import { body, handle, rateLimit } from "@/lib/server/http";
import { signingKey } from "@/lib/server/keys";
import { store } from "@/lib/server/store";

export async function POST(request: Request) {
  return handle(async () => {
    rateLimit(`verify:${request.headers.get("x-forwarded-for") ?? "local"}`, 40);
    const input = await body(request, z.record(z.string(), z.unknown()), 3_500_000);
    const valid = verifyRecord(input, publicKeyOf(signingKey()));
    if (!valid) return { valid, current: null };
    // A genuine but superseded record (an old price) must not look current.
    const { record } = input as unknown as SignedRecord;
    const shop = await store().loadBySlug(record.slug);
    return { valid, current: shop?.published?.record.version === record.version, version: record.version, issuedAt: record.issuedAt };
  });
}
