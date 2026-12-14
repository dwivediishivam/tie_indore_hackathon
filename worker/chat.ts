import { mkdtempSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { query } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { CLAUDE_CODE_MODEL, type Turn } from "../src/lib/llm.ts";
import { verify } from "../src/lib/worker-auth.ts";

const PORT = Number(process.env.PORT || 8787);
const SECRET = process.env.WORKER_SECRET ?? "";
const MAX_RUNS = 3;
const MAX_BODY = 200_000;
const TIMEOUT_MS = 45_000;

// A Claude plan token (claude setup-token) may serve only its owner: through a tunnel, plan mode answers only the owner's own workspaces.
const PLAN = !process.env.ANTHROPIC_API_KEY && Boolean(process.env.CLAUDE_CODE_OAUTH_TOKEN);
const OWNER_WORKSPACES = process.env.CLAUDE_CODE_WORKSPACES?.split(",").map((id) => id.trim()).filter(Boolean) ?? [];
const PROXY_HEADERS = ["x-forwarded-for", "forwarded", "x-real-ip", "cf-connecting-ip"];
if (SECRET.length < 32 || !(process.env.ANTHROPIC_API_KEY || PLAN)) {
  console.error("chat worker: set WORKER_SECRET (32+ characters: openssl rand -hex 32) and ANTHROPIC_API_KEY or CLAUDE_CODE_OAUTH_TOKEN (claude setup-token) in worker/.env");
  process.exit(1);
}

const requestSchema = z.object({
  system: z.string().max(60_000),
  turns: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(6_000) })).min(1).max(20),
  workspace: z.string().max(64).default(""),
});
// Claude Code starts here, so it never sees this repository or any project files.
const EMPTY_DIR = mkdtempSync(path.join(tmpdir(), "setu-chat-"));
// An empty config folder keeps out ~/.claude.json, memories and any saved sign-in: only the key or token above is used.
const EMPTY_CONFIG = mkdtempSync(path.join(tmpdir(), "setu-chat-config-"));
let running = 0;

const server = createServer((req, res) => {
  route(req, res).catch((error) => {
    console.error("chat worker: request failed", error instanceof Error ? error.message : error);
    if (!res.headersSent) reply(res, 502, { error: "Claude Code did not answer." });
  });
});
// Loopback only: a tunnel (Tailscale Funnel, cloudflared) forwards the public URL to 127.0.0.1.
server.listen(PORT, "127.0.0.1", () => console.log(`Claude Code chat worker on http://127.0.0.1:${PORT} (model ${CLAUDE_CODE_MODEL}, ${PLAN ? `your Claude plan: this laptop's website, and through a tunnel only ${OWNER_WORKSPACES.length} owner workspace(s)` : "API key"})`));

/** One reply from Claude Code with no tools, and none of this laptop's settings, MCP servers or saved sessions. */
async function ask(system: string, turns: Turn[]): Promise<string> {
  const abortController = new AbortController();
  const timer = setTimeout(() => abortController.abort(), TIMEOUT_MS);
  try {
    for await (const message of query({
      prompt: transcript(turns),
      options: {
        systemPrompt: system, model: CLAUDE_CODE_MODEL, effort: "low", maxTurns: 1,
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

async function route(req: IncomingMessage, res: ServerResponse) {
  if (req.method === "GET" && req.url === "/health") return reply(res, 200, { ok: true, running, model: CLAUDE_CODE_MODEL });
  if (req.method !== "POST" || req.url !== "/chat") return reply(res, 404, { error: "Not found." });
  const body = await readBody(req);
  if (body === null) return reply(res, 413, { error: "Too large." });
  if (!verify(body, req.headers, SECRET, Date.now() / 1000)) return reply(res, 401, { error: "Bad signature." });
  const input = requestSchema.safeParse(JSON.parse(body));
  if (!input.success) return reply(res, 400, { error: "Bad request." });
  if (PLAN && PROXY_HEADERS.some((h) => req.headers[h]) && !OWNER_WORKSPACES.includes(input.data.workspace))
    return reply(res, 403, { error: "This worker uses a personal Claude plan, so through a tunnel it answers only the owner's workspace." });
  if (running >= MAX_RUNS) return reply(res, 503, { error: "Busy." });
  running++;
  const started = Date.now();
  try {
    const text = await ask(input.data.system, input.data.turns);
    console.log(`chat: answered in ${Date.now() - started} ms`);
    reply(res, 200, { text });
  } finally {
    running--;
  }
}

/** The SDK takes one prompt, so earlier turns travel as a transcript ahead of the new message. */
function transcript(turns: Turn[]): string {
  if (turns.length === 1) return turns[0].content;
  const earlier = turns.slice(0, -1).map((t) => `${t.role === "user" ? "Owner" : "Setu"}: ${t.content}`);
  return ["Conversation so far:", ...earlier, "", `Owner's new message: ${turns.at(-1)!.content}`].join("\n");
}

function readBody(req: IncomingMessage): Promise<string | null> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY) { resolve(null); req.destroy(); } else chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function reply(res: ServerResponse, status: number, json: unknown) {
  res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(json));
}
