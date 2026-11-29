import { z } from "zod";
import { ActionError, propose } from "@/lib/actions";
import { interpret } from "@/lib/interpreter";
import { interpretWithModel } from "@/lib/llm";
import type { ChatMessage } from "@/lib/schema";
import { body, handle, HttpError, rateLimit, requireOwner } from "@/lib/server/http";
import { store } from "@/lib/server/store";
import { view } from "@/lib/server/view";

const HELP = "I didn't understand that, so nothing has changed. Try: \"Add Ratlami Sev 100 rupees per 500g\", \"Ratlami sev ka price 120 karo\", \"WhatsApp 9711878436\" or \"publish\".";

export async function POST(request: Request) {
  return handle(async () => {
    const id = await requireOwner();
    rateLimit(`chat:${id}`, 30);
    const { message } = await body(request, z.object({ message: z.string().trim().min(1).max(600) }));
    // Interpret before saving, so a retried save never calls the model a second time.
    const before = await store().load(id);
    if (!before) throw new HttpError(404, "Workspace not found. Reload the page.");
    let { commands, reply: answer } = interpret(message, before.passport);
    let drafted = "";
    if (!commands.length && !answer) {
      commands = await interpretWithModel(message, before.passport);
      if (commands.length) drafted = " (drafted by AI, please check carefully)";
    }
    const ws = await store().mutate(id, (current) => {
      let reply = answer;
      let pending = current.pending;
      if (commands.length) {
        try {
          pending = propose(current, commands, "chat");
          reply = `Here is what would change${drafted}. Nothing is saved until you approve.`;
        } catch (error) {
          if (!(error instanceof ActionError)) throw error;
          reply = error.message;
        }
      }
      const chat: ChatMessage[] = [...current.chat, { role: "owner", text: message }, { role: "setu", text: reply ?? HELP }];
      return { ...current, pending, chat: chat.slice(-60) };
    });
    return view(ws, new URL(request.url).origin);
  });
}
