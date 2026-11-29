import { publicKeyOf } from "@/lib/signing";
import { handle } from "@/lib/server/http";
import { signingKey } from "@/lib/server/keys";

export async function GET() {
  return handle(async () => ({
    algorithm: "Ed25519",
    publicKeyPem: publicKeyOf(signingKey()).export({ type: "spki", format: "pem" }),
    canonicalisation: "JSON with object keys sorted, no whitespace",
  }));
}
