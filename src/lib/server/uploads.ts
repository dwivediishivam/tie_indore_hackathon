import "server-only";
import type { Workspace } from "../schema.ts";
import { HttpError } from "./http.ts";
import { MAX_MEDIA_PER_WORKSPACE, putImage } from "./media.ts";
import { store } from "./store.ts";

export async function loadOwned(id: string): Promise<Workspace> {
  const ws = await store().load(id);
  if (!ws) throw new HttpError(404, "Workspace not found. Reload the page.");
  return ws;
}

export function assertRoom(ws: Workspace, adding = 1) {
  if ((ws.media?.length ?? 0) + adding > MAX_MEDIA_PER_WORKSPACE) throw new HttpError(409, "This workspace has reached its picture limit.");
}

/** Stores pictures and records that this workspace owns them. */
export async function keepImages(ws: Workspace, images: Buffer[]) {
  assertRoom(ws, images.length);
  const paths = await Promise.all(images.map((bytes) => putImage(ws.slug, bytes)));
  await store().mutate(ws.id, (current) => ({ ...current, media: [...new Set([...(current.media ?? []), ...paths])] }));
  return paths;
}
