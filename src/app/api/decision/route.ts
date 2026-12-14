import { after } from "next/server";
import { z } from "zod";
import { ActionError, approve, missingForPublish } from "@/lib/actions";
import type { Job } from "@/lib/jobs-types";
import { afterApprove, dispatchJobs } from "@/lib/jobs";
import type { ChatMessage, Workspace } from "@/lib/schema";
import { body, handle, requireOwner } from "@/lib/server/http";
import { signingKey } from "@/lib/server/keys";
import { store } from "@/lib/server/store";
import { view } from "@/lib/server/view";

function followUp(before: Workspace, after: Workspace): ChatMessage {
  if (after.published && !before.published)
    return { role: "setu", text: "Your website is live! Open it, share it, or make a poster for WhatsApp.", action: "share", suggestions: ["Make my website words better", `Change the colour to ${after.passport.business.theme === "indigo" ? "green" : "indigo"}`] };
  if (after.published) return { role: "setu", text: "Done. Your live website is updated." };
  const missing = missingForPublish(after.passport);
  return missing.length
    ? { role: "setu", text: `Saved. To go live I still need: ${missing.join(", ")}.` }
    : { role: "setu", text: "Saved. Everything needed is here. Shall I put your website live?", suggestions: ["Publish my website"] };
}

export async function POST(request: Request) {
  return handle(async () => {
    const id = await requireOwner();
    const { proposalId, approved } = await body(request, z.object({ proposalId: z.string(), approved: z.boolean() }));
    let planned: Job[] = [];
    const ws = await store().mutate(id, (current) => {
      if (current.pending?.id !== proposalId) throw new ActionError("That change was already applied or discarded, maybe in another tab. The screen now shows the latest.");
      const decided = approved ? approve(current, proposalId, signingKey()) : { ...current, pending: null };
      // An approved change also plans the matching Amazon Seller Central jobs for the owner's linked products.
      const next = approved ? afterApprove(current, decided, current.pending.commands) : decided;
      planned = (next.jobs ?? []).filter((j) => !(current.jobs ?? []).some((old) => old.id === j.id));
      const message: ChatMessage = approved ? followUp(current, next) : { role: "setu", text: "Discarded. Nothing changed." };
      // Do not repeat the same reminder after every small save.
      const repeated = approved && !next.published && current.chat.slice(-8).some((m) => m.role === "setu" && m.text.startsWith(message.text));
      return { ...next, chat: [...next.chat, withAmazon(repeated ? { ...message, text: "Saved ✓" } : message, planned)].slice(-60) };
    });
    if (ws.jobs?.some((j) => j.status === "queued")) after(() => dispatchJobs(id, planned));
    return view(ws, new URL(request.url).origin);
  });
}

function withAmazon(message: ChatMessage, planned: Job[]): ChatMessage {
  const lines = [...new Set(planned.map((j) => (j.status === "queued" ? "Amazon Seller Central mein bhi badal raha hoon; ho jaane par yahin bataunga." : j.result)))];
  return lines.length ? { ...message, text: [message.text, ...lines].join("\n") } : message;
}
