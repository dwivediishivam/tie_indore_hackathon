import { z } from "zod";
import { BANNER_STYLES, generateBanner, imageModelName, withinImageBudget, type BannerStyle } from "@/lib/llm";
import { body, handle, HttpError, rateLimit, requireOwner } from "@/lib/server/http";
import { store } from "@/lib/server/store";

export const maxDuration = 60;

export async function POST(request: Request) {
  return handle(async () => {
    const id = await requireOwner();
    const { style } = await body(request, z.object({ style: z.enum(Object.keys(BANNER_STYLES) as [BannerStyle, ...BannerStyle[]]) }));
    if (!imageModelName()) throw new HttpError(503, "AI images are not connected.");
    if (!(await store().load(id))) throw new HttpError(404, "Workspace not found.");
    rateLimit(`image:${id}`, 3);
    if (!withinImageBudget()) throw new HttpError(429, "Today's image limit has been reached.");
    const image = await generateBanner(style);
    if (!image) throw new HttpError(502, "The AI could not make an image. Please try again.");
    return { image };
  });
}
