import { z } from "zod";
import { propose } from "@/lib/actions";
import { commandSchema } from "@/lib/schema";
import { body, handle, requireOwner } from "@/lib/server/http";
import { store } from "@/lib/server/store";
import { view } from "@/lib/server/view";

/** Form edits (details, photos, publish) go through the same preview and approval as chat. */
export async function POST(request: Request) {
  return handle(async () => {
    const id = await requireOwner();
    const { commands } = await body(request, z.object({ commands: commandSchema.array().min(1).max(8) }), 120_000);
    const ws = await store().mutate(id, (current) => ({ ...current, pending: propose(current, commands, "form") }));
    return view(ws, new URL(request.url).origin);
  });
}
