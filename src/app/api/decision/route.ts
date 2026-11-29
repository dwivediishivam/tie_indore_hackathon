import { z } from "zod";
import { ActionError, approve } from "@/lib/actions";
import { body, handle, requireOwner } from "@/lib/server/http";
import { signingKey } from "@/lib/server/keys";
import { store } from "@/lib/server/store";
import { view } from "@/lib/server/view";

export async function POST(request: Request) {
  return handle(async () => {
    const id = await requireOwner();
    const { proposalId, approved } = await body(request, z.object({ proposalId: z.string(), approved: z.boolean() }));
    const ws = await store().mutate(id, (current) => {
      if (current.pending?.id !== proposalId) throw new ActionError("This proposal is no longer pending.");
      const next = approved ? approve(current, proposalId, signingKey()) : { ...current, pending: null };
      const text = !approved ? "Discarded. Nothing changed."
        : next.published ? `Approved. Your signed store is now at version ${next.version}.` : "Approved and saved to your Business Passport.";
      return { ...next, chat: [...next.chat, { role: "setu" as const, text }].slice(-60) };
    });
    return view(ws, new URL(request.url).origin);
  });
}
