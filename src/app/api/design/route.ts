import { z } from "zod";
import { draftPassport } from "@/lib/actions";
import { body, handle, HttpError, rateLimit, requireOwner } from "@/lib/server/http";
import { startDesign } from "@/lib/server/design";
import { store } from "@/lib/server/store";
import { view } from "@/lib/server/view";

// The design itself runs after the response, within this function's time.
export const maxDuration = 300;

export async function POST(request: Request) {
  return handle(async () => {
    const id = await requireOwner();
    rateLimit(`design:${id}`, 4);
    const { brief } = await body(request, z.object({ brief: z.string().trim().max(300).default("") }));
    const ws = await store().load(id);
    if (!ws) throw new HttpError(404, "Workspace not found. Reload the page.");
    if (!draftPassport(ws).business.name) throw new HttpError(409, "Tell Setu your business name first, then ask for a design.");
    return view(await startDesign(id, brief), new URL(request.url).origin);
  });
}
