import { handle, HttpError } from "@/lib/server/http";
import { store } from "@/lib/server/store";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  return handle(async () => {
    const shop = await store().loadBySlug((await params).slug);
    if (!shop?.published) throw new HttpError(404, "No published record.");
    return shop.published;
  });
}
