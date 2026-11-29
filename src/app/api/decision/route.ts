import { z } from "zod";
import { ActionError, approve, missingForPublish } from "@/lib/actions";
import type { ChatMessage, Workspace } from "@/lib/schema";
import { body, handle, requireOwner } from "@/lib/server/http";
import { signingKey } from "@/lib/server/keys";
import { store } from "@/lib/server/store";
import { view } from "@/lib/server/view";

function followUp(before: Workspace, after: Workspace): ChatMessage {
  if (after.published && !before.published)
    return { role: "setu", text: "Your website is live! Open it, share it, or make a poster for WhatsApp.", action: "share", suggestions: ["Make my website words better", `Change the colour to ${after.passport.business.theme === "indigo" ? "green" : "indigo"}`] };
  if (after.published) return { role: "setu", text: `Done. Your live website is updated (version ${after.version}).` };
  const missing = missingForPublish(after.passport);
  return missing.length
    ? { role: "setu", text: `Saved. To go live I still need: ${missing.join(", ")}.` }
    : { role: "setu", text: "Saved. Everything needed is here. Shall I put your website live?", suggestions: ["Publish my website"] };
}

export async function POST(request: Request) {
  return handle(async () => {
    const id = await requireOwner();
    const { proposalId, approved } = await body(request, z.object({ proposalId: z.string(), approved: z.boolean() }));
    const ws = await store().mutate(id, (current) => {
      if (current.pending?.id !== proposalId) throw new ActionError("This proposal is no longer pending.");
      const next = approved ? approve(current, proposalId, signingKey()) : { ...current, pending: null };
      const message: ChatMessage = approved ? followUp(current, next) : { role: "setu", text: "Discarded. Nothing changed." };
      // Do not repeat the same reminder after every small save.
      const repeated = approved && !next.published && current.chat.slice(-8).some((m) => m.role === "setu" && m.text === message.text);
      return { ...next, chat: [...next.chat, repeated ? { ...message, text: "Saved ✓" } : message].slice(-60) };
    });
    return view(ws, new URL(request.url).origin);
  });
}
