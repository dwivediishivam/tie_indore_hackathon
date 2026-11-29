import { z } from "zod";
import { imageModelName, SCENES, studioPhoto, withinImageBudget, type Scene } from "@/lib/ai-images";
import { body, handle, HttpError, rateLimit, requireOwner } from "@/lib/server/http";
import { getImage, mimeOf } from "@/lib/server/media";
import { assertRoom, keepImages, loadOwned } from "@/lib/server/uploads";

export const maxDuration = 60;

/** Raw photo in, studio-style photo out. The original is never replaced. */
export async function POST(request: Request) {
  return handle(async () => {
    const id = await requireOwner();
    const { path, scene } = await body(request, z.object({ path: z.string(), scene: z.enum(Object.keys(SCENES) as [Scene, ...Scene[]]) }));
    if (!imageModelName()) throw new HttpError(503, "AI photos are not connected.");
    const ws = await loadOwned(id);
    if (!(ws.media ?? []).includes(path)) throw new HttpError(403, "That image is not one of your uploads.");
    assertRoom(ws);
    rateLimit(`enhance:${id}`, 8);
    const original = await getImage(path);
    if (!original) throw new HttpError(404, "That picture was not found.");
    if (!withinImageBudget()) throw new HttpError(429, "Today's AI picture limit has been reached.");
    const result = await studioPhoto(original, mimeOf(path), scene);
    if (!result) throw new HttpError(502, "The AI could not restyle this photo. Please try again.");
    const [enhanced] = await keepImages(ws, [result]);
    return { path: enhanced };
  });
}
