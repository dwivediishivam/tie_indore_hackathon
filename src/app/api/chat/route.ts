import { after } from "next/server";
import { z } from "zod";
import { ActionError, draftPassport, proposeMore } from "@/lib/actions";
import { converse, type AgentReply } from "@/lib/agent";
import { isAmazonImportIntent } from "@/lib/interpreter";
import { answerJob, dispatchJobs, importReply, startImport, waitingJob } from "@/lib/jobs";
import type { ChatMessage, Command, Proposal, Workspace } from "@/lib/schema";
import { body, handle, HttpError, rateLimit, requireOwner } from "@/lib/server/http";
import { store } from "@/lib/server/store";
import { view } from "@/lib/server/view";

export const maxDuration = 60;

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
    const { message } = await body(request, z.object({ message: z.string().trim().min(1).max(1500) }));
    // Think before saving, so a retried save never calls the model a second time.
    const before = await store().load(id);
    if (!before) throw new HttpError(404, "Workspace not found. Reload the page.");
    // A reply to a waiting Amazon job goes to the laptop; "Mera Amazon store jodo" starts a read-only import.
    const waiting = waitingJob(before);
    const answer = waiting && await answerJob(id, waiting, message) ? plain("Thik hai, Amazon ka kaam aage badh raha hai.")
      : isAmazonImportIntent(message) ? plain(importReply(await startImport(id)))
      : await converse(message, draftPassport(before), before.chat, Boolean(before.published), id);
    // Jobs left queued while the laptop was offline go again with any message.
    if (before.jobs?.some((j) => j.status === "queued")) after(() => dispatchJobs(id, []));

    const ws = await store().mutate(id, (current) => {
      let { reply } = answer;
      let pending = current.pending;
      if (answer.commands.length) {
        const result = addToPreview(current, answer.commands);
        pending = result.pending;
        // Never leave the assistant claiming it prepared something that was refused.
        if (!result.added) reply = result.problems.join("\n") || reply;
        else if (result.problems.length) reply = [reply, ...result.problems].join("\n");
      }
      const chat: ChatMessage[] = [...current.chat, { role: "owner", text: message }, {
        role: "setu", text: reply,
        ...(answer.suggestions.length ? { suggestions: answer.suggestions } : {}),
        ...(answer.action ? { action: answer.action } : {}),
      }];
      return { ...current, pending, chat: chat.slice(-60) };
    });
    return view(ws, new URL(request.url).origin);
  });
}

const plain = (reply: string): AgentReply => ({ reply, commands: [], suggestions: [], usedModel: false });
