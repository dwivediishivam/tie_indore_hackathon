import { z } from "zod";
import { body, handle, rateLimit, requireOwner } from "@/lib/server/http";
import { keepImages, loadOwned } from "@/lib/server/uploads";

export async function POST(request: Request) {
  return handle(async () => {
    const id = await requireOwner();
    rateLimit(`media:${id}`, 40);
    const { data } = await body(request, z.object({ data: z.string().regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, "Use a JPG, PNG or WebP picture.") }), 2_500_000);
    const [path] = await keepImages(await loadOwned(id), [Buffer.from(data.slice(data.indexOf(",") + 1), "base64")]);
    return { path };
  });
}
