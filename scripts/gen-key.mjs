import { generateKeyPairSync, randomBytes } from "node:crypto";
const { privateKey } = generateKeyPairSync("ed25519");
console.log("SIGNING_PRIVATE_KEY=" + privateKey.export({ type: "pkcs8", format: "der" }).toString("base64"));
console.log("SESSION_SECRET=" + randomBytes(32).toString("hex"));
