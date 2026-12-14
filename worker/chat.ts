import { mkdtempSync } from "node:fs";
import type { IncomingHttpHeaders } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { query, type SDKUserMessage } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { CLAUDE_CODE_MODEL, type Photo, type Turn } from "../src/lib/llm.ts";
import { ownerWorkspaces } from "../src/lib/worker-auth.ts";

// A Claude plan token (claude setup-token) may serve only its owner: through a tunnel, plan mode answers only the owner's own workspaces.
export const PLAN = !process.env.ANTHROPIC_API_KEY && Boolean(process.env.CLAUDE_CODE_OAUTH_TOKEN);
export const HAS_CLAUDE = Boolean(process.env.ANTHROPIC_API_KEY || process.env.CLAUDE_CODE_OAUTH_TOKEN);

const PROXY_HEADERS = ["x-forwarded-for", "forwarded", "x-real-ip", "cf-connecting-ip"];
const MAX_RUNS = 3;
const TIMEOUT_MS = 45_000;
const LONG_TIMEOUT_MS = 240_000;
const requestSchema = z.object({
  system: z.string().max(200_000),
  turns: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(6_000) })).min(1).max(20),
  workspace: z.string().max(64).default(""),
  photos: z.array(z.object({ mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]), data: z.string().max(2_600_000) })).max(4).default([]),
  /** A whole web page: more time and more thought than a chat reply. */
  long: z.boolean().default(false),
});
// Claude Code starts here, so it never sees this repository or any project files.
const EMPTY_DIR = mkdtempSync(path.join(tmpdir(), "setu-chat-"));
// An empty config folder keeps out ~/.claude.json, memories and any saved sign-in: only the key or token above is used.
const EMPTY_CONFIG = mkdtempSync(path.join(tmpdir(), "setu-chat-config-"));
let running = 0;

/** Answers a signed POST /chat as [status, body]. The caller has already checked the signature. */
export async function chat(json: unknown, headers: IncomingHttpHeaders): Promise<[number, unknown]> {
  if (!HAS_CLAUDE) return [503, { error: "Set ANTHROPIC_API_KEY or CLAUDE_CODE_OAUTH_TOKEN in worker/.env for chat." }];
  const input = requestSchema.safeParse(json);
  if (!input.success) return [400, { error: "Bad request." }];
  if (PLAN && PROXY_HEADERS.some((h) => headers[h]) && !ownerWorkspaces().includes(input.data.workspace))
    return [403, { error: "This worker uses a personal Claude plan, so through a tunnel it answers only the owner's workspace." }];
  if (running >= MAX_RUNS) return [503, { error: "Busy." }];
  running++;
  const started = Date.now();
  try {
    const text = await ask(input.data.system, input.data.turns, input.data.photos, input.data.long);
    console.log(`chat: answered in ${Date.now() - started} ms`);
    return [200, { text }];
  } catch (error) {
    console.error("chat: failed", error instanceof Error ? error.message : error);
    return [502, { error: "Claude Code did not answer." }];
  } finally {
    running--;
  }
}

/** One reply from Claude Code with no tools, and none of this laptop's settings, MCP servers or saved sessions. */
async function ask(system: string, turns: Turn[], photos: Photo[], long: boolean): Promise<string> {
  const abortController = new AbortController();
  const timer = setTimeout(() => abortController.abort(), long ? LONG_TIMEOUT_MS : TIMEOUT_MS);
  try {
    for await (const message of query({
      prompt: photos.length ? withPhotos(transcript(turns), photos) : transcript(turns),
      options: {
        systemPrompt: system, model: CLAUDE_CODE_MODEL, effort: long ? "medium" : "low", maxTurns: 1,
        tools: [], disallowedTools: ["*"], skills: [], settingSources: [], strictMcpConfig: true, mcpServers: {},
        persistSession: false, cwd: EMPTY_DIR, env: { ...process.env, CLAUDE_CONFIG_DIR: EMPTY_CONFIG }, abortController,
      },
    })) {
      if (message.type !== "result") continue;
      if (message.subtype === "success" && !message.is_error) return message.result;
      throw new Error(`Claude Code failed: ${message.subtype === "success" ? message.result : message.subtype}`);
    }
    throw new Error("Claude Code ended without a result.");
  } finally {
    clearTimeout(timer);
  }
}

/** The SDK takes one prompt, so earlier turns travel as a transcript ahead of the new message. */
function transcript(turns: Turn[]): string {
  if (turns.length === 1) return turns[0].content;
  const earlier = turns.slice(0, -1).map((t) => `${t.role === "user" ? "Owner" : "Setu"}: ${t.content}`);
  return ["Conversation so far:", ...earlier, "", `Owner's new message: ${turns.at(-1)!.content}`].join("\n");
}

/** The owner's new message with their attached photos, so Claude can see them. */
async function* withPhotos(text: string, photos: Photo[]): AsyncGenerator<SDKUserMessage> {
  yield {
    type: "user", parent_tool_use_id: null,
    message: { role: "user", content: [
      ...photos.map((p) => ({ type: "image" as const, source: { type: "base64" as const, media_type: p.mediaType as "image/jpeg", data: p.data } })),
      { type: "text" as const, text },
    ] },
  };
}
