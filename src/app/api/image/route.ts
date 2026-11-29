import { z } from "zod";
import { BANNER_STYLES, generateBanner, imageModelName, withinImageBudget, type BannerStyle } from "@/lib/ai-images";
import { body, handle, HttpError, rateLimit, requireOwner } from "@/lib/server/http";
import { assertRoom, keepImages, loadOwned } from "@/lib/server/uploads";

export const maxDuration = 60;

/** A decorative cover picture for the website. */
export async function POST(request: Request) {
  return handle(async () => {
    const id = await requireOwner();
    const { style } = await body(request, z.object({ style: z.enum(Object.keys(BANNER_STYLES) as [BannerStyle, ...BannerStyle[]]) }));
    if (!imageModelName()) throw new HttpError(503, "AI pictures are not connected.");
    const ws = await loadOwned(id);
    assertRoom(ws);
    rateLimit(`image:${id}`, 4);
    if (!withinImageBudget()) throw new HttpError(429, "Today's AI picture limit has been reached.");
    const image = await generateBanner(style);
    if (!image) throw new HttpError(502, "The AI could not make a picture. Please try again.");
    const [path] = await keepImages(ws, [image]);
    return { path };
  });
}
