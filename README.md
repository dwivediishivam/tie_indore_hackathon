# Vyapar Setu

**Live:** https://tieindorehackathon.vercel.app

One conversation, one business record, every channel. Team Spambots' prototype for BUILD 2036, Frontier 03 (Digital Infrastructure).

Team: Janesh Kapoor, Shivam Dwivedi, Tushar Chandra, Varsha Bhaskar.

## Run

Needs Node 22.18 or newer.

```bash
npm install
npm run dev            # http://localhost:3000/studio, core features need no keys
npm test               # core rules
npm run build && npm start
node scripts/e2e.mjs http://localhost:3000   # against a running server
node scripts/benchmark.mjs && node scripts/benchmark-blind2.mjs
node --env-file=.env.local scripts/benchmark-ai.mjs 2     # uses the model
node --env-file=.env.local scripts/ai-safety.mjs          # uses the model
```

For AI help, copy `.env.example` to `.env.local` and set `LLM_API_KEY`. Default model: `gpt-6-luna`.

## Judge walkthrough

1. Open `/studio`, choose **Try a sample Indore namkeen shop**, check the preview and **Approve**.
2. Send `Ratlami sev ka price 120 karo` and approve. Then try `Ratlami Sev now costs 130`, which the rules miss and the AI drafts.
3. **Create**: download a poster and the store QR. **Connect**: see what each service still needs.
4. **Store → View store**: order on WhatsApp. The order appears under **Orders**.
5. On the store, choose **Check it yourself**, press **Verify**, then **Tamper test** and **Verify** again.

## Architecture

```mermaid
flowchart LR
  O[Owner chat or form] --> I[Rule parser]
  I -. only if not understood .-> M[Optional LLM]
  I --> V[Zod command schema]
  M --> V
  V --> P[Before/after preview]
  P -->|owner approves| R[(Business Passport)]
  R --> L[Hash-linked change log]
  R --- D[(Private object storage)]
  R --> S[Ed25519-signed public record]
  S --> F[Storefront and test checkout]
  S --> E[WhatsApp, caption, CSV, ONDC-style JSON]
  S --> C[Public verify page]
  R --> K[Dated compliance rules]
```

## What is real

| Feature | Status |
|---|---|
| Chat in Hinglish, English and simple Hindi commands; preview and approval | Live |
| AI fallback and wording drafts (`gpt-6-luna`) | Live when a key is set |
| Claim guard on store text | Live (pattern list, not a legal review) |
| Storefront with four colours, photo framing, posters, store QR | Live |
| Signed record, outdated and tamper checks, hash-linked change log | Live |
| Order list, sales summary, order slips; owner-set status and "money received" | Live |
| Store website: products, about, visit and contact, search metadata | Live |
| AI decorative banner (`gpt-image-2.6-flare`, four fixed styles; about USD 0.02 each in one test) | Live when a key is set |
| Price list, counter QR card, business profile (print or save as PDF) | Live; self-declared, not official forms |
| Share screens for WhatsApp, Telegram, Facebook, X, LinkedIn, email; Hindi message | Links; the owner posts |
| Seller's own payment page (allow-listed providers) | Live link; **no real payment tested**; cannot be confirmed |
| WhatsApp order message | Live link; the buyer must press send |
| UPI link and QR to the seller's own ID | Standard intent link; **not tested with a real UPI app**; payment cannot be confirmed |
| Test checkout | Simulated |
| Compliance checklist (reviewed 30 Nov 2026) | Live, guidance only |
| Connections hub: 19 services with readiness, files and links | Directory only; nothing is connected |
| Voice input | Uses the browser speech service; **not tested** |
| Recovery key, data download, workspace deletion | Live |
| Neon Object Storage (private bucket, conditional writes) | Live, tested |
| Neon Postgres | Code present, **not tested** against a live database |
| ONDC, marketplace, bank, gateway and government APIs | Not built |

## Test results (30 November 2026, run locally)

- 24 core tests and 55 end-to-end checks (with the live models), 30 November 2026. The first 44 were also run on the deployed site; see the latest run for the rest.
- Phrase set 1 (30): rules scored 24/30 on the first, blind run. After fixes: 30/30 (not blind).
- Phrase set 2 (24), written after those fixes: rules 18/24 blind, with 1 wrong preview. Rules plus AI, first model run: 23/24, the same wrong preview coming from the rules. After fixing it: rules 19/24, rules plus AI 24/24 (not blind).
- 7 hostile or risky messages sent to the model: 0 unwanted previews.
- The phrases were written during development, so these are not independent tests. Model output can vary between runs.

## Limits

- A signature shows a record is unchanged since this platform signed it, not that the details are true.
- Someone with full database access could rewrite or truncate the change log. An external anchor is future work.
- No accounts. Anyone holding the recovery key controls the workspace, and a key cannot be revoked except by deleting the workspace.
- Anyone can place order requests on a public store. Rate and AI limits are per server instance. Only the latest 50 orders are kept.
- The claim guard matches a list of patterns and can be worded around.
- With AI on, a message the rules do not understand is sent to the model provider along with the product list. Wording drafts send business name, city, type and products. Long numbers, emails and UPI IDs are masked; names and other free text are not.
- The sample shop shows the team WhatsApp number publicly.

## Deploy (Vercel)

Set these environment variables, then deploy: `SESSION_SECRET` and `SIGNING_PRIVATE_KEY` (from `node scripts/gen-key.mjs`), storage (either the five `SETU_S3_*` values or `DATABASE_URL`), and optionally the `LLM_*` values. See `.env.example`. `vercel.json` runs the functions in the US East (Ohio) area, next to the storage. Also set a spending limit with the model provider.

Object storage must support conditional writes (`If-Match`, `If-None-Match`) and keep the bucket private. Neon Object Storage was tested for both on 30 November 2026.

## Reuse disclosure

Builds on Team Spambots' earlier project, Vyapar.AI (AWS AI for Bharat Hackathon). Carried over: the product direction (helping Indian small businesses sell online), the Next.js, TypeScript, Tailwind and Neon stack, and the idea of calling an OpenAI-compatible model API. The application code in this folder was newly written for BUILD 2036.
