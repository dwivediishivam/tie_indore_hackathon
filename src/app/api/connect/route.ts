import { z } from "zod";
import { CHANNELS } from "@/lib/channels";
import { body, handle, requireOwner } from "@/lib/server/http";
import { store } from "@/lib/server/store";
import { view } from "@/lib/server/view";

/** Switches a placeholder connector on or off. No request is made to the outside service. */
export async function POST(request: Request) {
  return handle(async () => {
    const id = await requireOwner();
    const input = await body(request, z.object({ channelId: z.enum(CHANNELS.map((c) => c.id) as [string, ...string[]]), on: z.boolean() }));
    const ws = await store().mutate(id, (current) => {
      const sandbox = { ...current.sandbox };
      if (input.on) sandbox[input.channelId] = new Date().toISOString();
      else delete sandbox[input.channelId];
      return { ...current, sandbox };
    });
    return view(ws, new URL(request.url).origin);
  });
}
