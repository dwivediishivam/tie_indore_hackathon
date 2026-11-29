import { handle, ownerId, startSession, rateLimit } from "@/lib/server/http";
import { store } from "@/lib/server/store";
import { view } from "@/lib/server/view";

export async function GET(request: Request) {
  return handle(async () => {
    let id = await ownerId();
    if (!id) {
      rateLimit(`new:${request.headers.get("x-forwarded-for") ?? "local"}`, 20);
      id = await startSession();
    }
    const ws = (await store().load(id)) ?? (await store().mutate(id, (w) => w));
    return view(ws, new URL(request.url).origin);
  });
}
