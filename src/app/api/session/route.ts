import { z } from "zod";
import { body, endSession, handle, HttpError, idFromToken, rateLimit, requireOwner, setSession, tokenFor } from "@/lib/server/http";
import { removeImages } from "@/lib/server/media";
import { emptyWorkspace } from "@/lib/schema";
import { slugFor, store } from "@/lib/server/store";

/** Recovery key, restore on another device, starting over on the same account, and permanent deletion. */
export async function POST(request: Request) {
  return handle(async () => {
    const input = await body(request, z.discriminatedUnion("action", [
      z.object({ action: z.literal("key") }),
      z.object({ action: z.literal("restore"), key: z.string().max(200) }),
      z.object({ action: z.literal("reset"), confirm: z.literal("RESET") }),
      z.object({ action: z.literal("delete"), confirm: z.literal("DELETE") }),
    ]));
    if (input.action === "restore") {
      rateLimit(`restore:${request.headers.get("x-forwarded-for") ?? "local"}`, 10);
      const id = idFromToken(input.key.trim());
      if (!id || !(await store().load(id))) throw new HttpError(403, "That recovery key is not valid.");
      await setSession(id);
      return { ok: true };
    }
    const id = await requireOwner();
    if (input.action === "key") return { key: tokenFor(id) };
    if (input.action === "reset") {
      // Same id, so the recovery key and any access tied to this account (such as the Claude allow-list) carry over.
      const before = await store().load(id);
      await store().mutate(id, () => emptyWorkspace(id, slugFor(id)));
      if (before) await removeImages(before.slug);
      return { ok: true };
    }
    const ws = await store().load(id);
    await store().remove(id);
    if (ws) await removeImages(ws.slug);
    await endSession();
    return { ok: true };
  });
}
