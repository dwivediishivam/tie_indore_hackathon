import { after } from "next/server";
import { z } from "zod";
import { ActionError, draftPassport, proposeMore } from "@/lib/actions";
import { converse, type AgentReply } from "@/lib/agent";
import { isAmazonImportIntent } from "@/lib/interpreter";
import { answerJob, dispatchJobs, importReply, startImport, waitingJob } from "@/lib/jobs";
import { MEDIA_PATH, type ChatMessage, type Command, type Proposal, type Workspace } from "@/lib/schema";
import { body, handle, HttpError, rateLimit, requireOwner } from "@/lib/server/http";
import { startDesign } from "@/lib/server/design";
import { syncDodo } from "@/lib/server/dodo";
import { getImage, mimeOf } from "@/lib/server/media";
import { store } from "@/lib/server/store";
import { view } from "@/lib/server/view";

// A design the reply asks for runs after the response, within this function's time.
export const maxDuration = 300;

/** Adds what it can to the waiting preview. One bad item never throws away the rest. */
function addToPreview(ws: Workspace, commands: Command[]) {
  let pending: Proposal | null = ws.pending;
  const problems: string[] = [];
  let added = 0;
  try {
    return { pending: proposeMore(ws, commands, "chat"), added: commands.length, problems };
  } catch (error) {
    if (!(error instanceof ActionError)) throw error;
  }
  for (const command of commands) {
    try { pending = proposeMore({ ...ws, pending }, [command], "chat"); added++; }
    catch (error) {
      if (!(error instanceof ActionError)) throw error;
      problems.push(error.message);
    }
  }
  return { pending, added, problems: [...new Set(problems)] };
}

export async function POST(request: Request) {
  return handle(async () => {
    const id = await requireOwner();
    rateLimit(`chat:${id}`, 30);
    const { message, images } = await body(request, z.object({ message: z.string().trim().min(1).max(1500), images: z.array(z.string().regex(MEDIA_PATH)).max(4).default([]) }));
    // Think before saving, so a retried save never calls the model a second time.
    const loaded = await store().load(id);
    if (!loaded) throw new HttpError(404, "Workspace not found. Reload the page.");
    const { ws: before, payments } = await syncDodo(loaded);
    if (images.some((path) => !before.media.includes(path))) throw new HttpError(403, "That image is not one of your uploads.");
    const photos = (await Promise.all(images.map(async (path) => {
      const bytes = await getImage(path);
      return bytes && { path, mediaType: mimeOf(path), data: bytes.toString("base64") };
    }))).filter((p) => p !== null);
    // A reply to a waiting Amazon job goes to the laptop; "Mera Amazon store jodo" starts a read-only import.
    const waiting = waitingJob(before);
    const answer = waiting && await answerJob(id, waiting, message) ? plain("Thik hai, Amazon ka kaam aage badh raha hai.")
      : isAmazonImportIntent(message) ? plain(importReply(await startImport(id)))
      : await converse(message, draftPassport(before), before.chat, Boolean(before.published), id, { photos, orders: before.orders, payments });
    // Jobs left queued while the laptop was offline go again with any message.
    if (before.jobs?.some((j) => j.status === "queued")) after(() => dispatchJobs(id, []));

    let ws = await store().mutate(id, (current) => {
      let { reply } = answer;
      let pending = current.pending;
      if (answer.commands.length) {
        const result = addToPreview(current, answer.commands);
        pending = result.pending;
        // Never leave the assistant claiming it prepared something that was refused.
        if (!result.added) reply = result.problems.join("\n") || reply;
        else if (result.problems.length) reply = [reply, ...result.problems].join("\n");
      }
      const orders = current.orders.map((o) => {
        const update = answer.orderUpdates?.find((u) => u.orderId === o.id);
        return update ? { ...o, status: update.status ?? o.status, paid: update.paid ?? o.paid } : o;
      });
      const chat: ChatMessage[] = [...current.chat, { role: "owner", text: message, ...(images.length ? { images } : {}) }, {
        role: "setu", text: reply,
        ...(answer.suggestions.length ? { suggestions: answer.suggestions } : {}),
        ...(answer.action ? { action: answer.action } : {}),
        ...(answer.artifact ? { artifact: answer.artifact } : {}),
      }];
      return { ...current, pending, orders, chat: chat.slice(-60) };
    });
    if (answer.design && draftPassport(ws).business.name) ws = await startDesign(id, answer.design);
    // The model may promise a design without a business name to put on it; correct the reply instead of failing quietly.
    else if (answer.design) ws = await store().mutate(id, (current) => ({ ...current, chat: [...current.chat, { role: "setu" as const, text: "To design your website I first need your business name. What is it called?" }].slice(-60) }));
    return view(ws, new URL(request.url).origin);
  });
}

const plain = (reply: string): AgentReply => ({ reply, commands: [], suggestions: [], usedModel: false });
