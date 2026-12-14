import "server-only";
import { after } from "next/server";
import { ActionError, draftPassport, proposeMore } from "../actions.ts";
import { askPage } from "../llm.ts";
import { extractPage, pagePrompt, pageProblems } from "../page.ts";
import type { Workspace } from "../schema.ts";
import { store } from "./store.ts";

/** A design still running; one older than this was cut off and no longer blocks a new one. */
const STALE_MS = 6 * 60_000;

export const designing = (ws: Workspace) => Boolean(ws.designing && Date.now() - Date.parse(ws.designing.since) < STALE_MS);

/** Starts designing the shop's website in the background, unless a design is already running. The result arrives as a proposal. */
export async function startDesign(id: string, brief: string): Promise<Workspace> {
  let started = false;
  const ws = await store().mutate(id, (current) => {
    if (designing(current)) return current;
    started = true;
    return { ...current, designing: { since: new Date().toISOString(), brief } };
  });
  if (started) after(() => runDesign(id, brief));
  return ws;
}

/** Two attempts at most; the page is shown only once it passes every check, so the owner never sees a broken one. */
async function runDesign(id: string, brief: string) {
  let html: string | null = null;
  try {
    const ws = await store().load(id);
    let problems: string[] = [];
    // A note reworks the current page; an empty brief starts again from scratch.
    const current = brief ? ws && draftPassport(ws).page?.html : undefined;
    for (let attempt = 0; ws && attempt < 2 && !html; attempt++) {
      const { system, prompt } = pagePrompt(draftPassport(ws), brief, problems, current ?? undefined);
      const page = extractPage((await askPage(system, prompt, id)) ?? "");
      problems = page ? pageProblems(page) : ["The reply was not one whole HTML document; it may have been cut off. Keep it shorter."];
      if (page && !problems.length) html = page;
      else console.error(`design: attempt ${attempt + 1} rejected: ${problems.join(" | ")}`);
    }
  } catch (error) {
    console.error("design: failed", error instanceof Error ? error.message : error);
  }
  await store().mutate(id, (current) => {
    const { designing: _done, ...rest } = current;
    let pending = current.pending;
    let text = "I could not finish a design this time, so your website stays as it is. Ask me again to try once more.";
    if (html) {
      try {
        pending = proposeMore(current, [{ type: "set_page", html }], "chat");
        text = "Your new website is ready. Look through the preview, then press Apply to keep it.";
      } catch (error) {
        if (!(error instanceof ActionError)) throw error;
      }
    }
    return { ...rest, pending, chat: [...current.chat, { role: "setu" as const, text }].slice(-60) };
  });
}
