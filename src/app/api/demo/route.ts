import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { propose } from "@/lib/actions";
import { DEMO_FILES, demoCommands, DEMO_PRODUCTS } from "@/lib/demo";
import { body, handle, HttpError, rateLimit, requireOwner } from "@/lib/server/http";
import { store } from "@/lib/server/store";
import { keepImages, loadOwned } from "@/lib/server/uploads";
import { view } from "@/lib/server/view";

export const maxDuration = 60;

/** Prepares the fictional demo shop as a normal preview. The visitor still applies it. */
export async function POST(request: Request) {
  return handle(async () => {
    const id = await requireOwner();
    await body(request, z.object({}));
    rateLimit(`demo:${id}`, 4);
    const ws = await loadOwned(id);
    if (ws.passport.products.length) throw new HttpError(409, "The demo can only be loaded into an empty workspace.");
    const files = await Promise.all(DEMO_FILES.map((name) => readFile(path.join(process.cwd(), "public", "demo", `${name}.jpg`))));
    const paths = await keepImages(ws, files);
    const media = Object.fromEntries(DEMO_FILES.map((name, i) => [name, paths[i]]));
    const commands = demoCommands(media, DEMO_PRODUCTS.map(() => randomUUID()));
    const next = await store().mutate(id, (current) => ({
      ...current,
      pending: propose(current, commands, "form"),
      chat: [...current.chat,
        { role: "owner" as const, text: "Show me the demo shop from Bagh." },
        { role: "setu" as const, text: "I have prepared Reva Chhaap, a made-up block-print shop from Bagh: six products with studio photos, website words, questions and a cover picture. Look at the preview, then press Apply to put it live." },
      ].slice(-60),
    }));
    return view(next, new URL(request.url).origin);
  });
}
