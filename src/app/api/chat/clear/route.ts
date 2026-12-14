import { z } from "zod";
import { body, handle, requireOwner } from "@/lib/server/http";
import { store } from "@/lib/server/store";
import { view } from "@/lib/server/view";

/** Starts a fresh conversation. The shop, its waiting preview and its change log stay as they are. */
export async function POST(request: Request) {
  return handle(async () => {
    const id = await requireOwner();
    await body(request, z.object({}));
    const ws = await store().mutate(id, (current) => ({ ...current, chat: [] }));
    return view(ws, new URL(request.url).origin);
  });
}
