import { z } from "zod";
import { draftCopy, LANGUAGE_NAMES, modelName } from "@/lib/llm";
import { body, handle, HttpError, rateLimit, requireOwner } from "@/lib/server/http";
import { store } from "@/lib/server/store";

export async function POST(request: Request) {
  return handle(async () => {
    const id = await requireOwner();
    rateLimit(`draft:${id}`, 10);
    const { kind, productId, language } = await body(request, z.object({
      kind: z.enum(["tagline", "description", "caption", "whatsapp", "festival"]), productId: z.string().optional(), language: z.enum(LANGUAGE_NAMES).default("hinglish"),
    }));
    if (!modelName(id)) throw new HttpError(503, "No AI model is connected.");
    const ws = await store().load(id);
    if (!ws) throw new HttpError(404, "Workspace not found.");
    const result = await draftCopy(kind, ws.passport, productId, id, language);
    if (!result.options.length && !result.blocked) throw new HttpError(502, "The AI model did not return a usable draft.");
    return result;
  });
}
