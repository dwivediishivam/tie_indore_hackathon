import { z } from "zod";
import { CHANNELS } from "@/lib/channels";
import { body, handle, requireOwner } from "@/lib/server/http";
import { store } from "@/lib/server/store";
import { view } from "@/lib/server/view";

/** A private to-do marker. It is never published and never presented as a connection. */
export async function POST(request: Request) {
  return handle(async () => {
    const id = await requireOwner();
    const input = await body(request, z.object({ channelId: z.enum(CHANNELS.map((c) => c.id) as [string, ...string[]]), value: z.enum(["started", "applied", "done"]).nullable() }));
    const ws = await store().mutate(id, (current) => {
      const progress = { ...current.progress };
      if (input.value) progress[input.channelId] = input.value;
      else delete progress[input.channelId];
      return { ...current, progress };
    });
    return view(ws, new URL(request.url).origin);
  });
}
