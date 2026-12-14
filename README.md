# Vyapar Setu

**Say it, and your shop is online.** Chat in Hindi, Hinglish or English. Setu builds a small business its website, turns phone photos into studio shots, makes posters, takes orders and gets its papers ready. You approve every change.

Team Spambots · TiE Indore **BUILD 2036** · Digital Infrastructure

## Links

| | |
|---|---|
| Live site | https://tieindorehackathon.vercel.app |
| The app | https://tieindorehackathon.vercel.app/app |
| Example shop | https://tieindorehackathon.vercel.app/example |
| Presentation (.pptx, team design on the official template) | [Download the .pptx](https://github.com/dwivediishivam/tie_indore_hackathon/raw/main/docs/Vyapar_Setu_BUILD2036_Deck.pptx) · [PDF copy](docs/Vyapar_Setu_BUILD2036_Deck.pdf) |
| Presentation (Claude Slides artifact, same design) | https://claude.ai/artifact/7ysc3R9c6VUTkutCwYMFnc |
| Presentation served by the live site | https://tieindorehackathon.vercel.app/deck/Vyapar_Setu_BUILD2036_Deck.pptx · https://tieindorehackathon.vercel.app/deck/Vyapar_Setu_BUILD2036_Deck.pdf |
| Walkthrough video | https://tieindorehackathon.vercel.app/demo.mp4 |
| GitHub | https://github.com/dwivediishivam/tie_indore_hackathon |
| Competition | https://hack2skill.com/event/build2036 · https://tieglobalsummit.org/hackathon |

![The landing page: a shop shutter raised over the demo shop](docs/screenshots/01-landing.jpg)

## The landing page

Designed around an Indian market street and a Bagh printing table: a painted shutter that rolls up as you scroll, one workbench where a chat turns into a photo, shop, seal, poster and order, a cloth you can block-print, a drag slider that compares the real and AI-styled photos, and a change book whose seal breaks when tampered with. The type is Anek, Yatra One, Mukta and Courier Prime. The change book is a small SHA-256 demonstration in the browser; real shops use Ed25519 signatures.

![The change book demonstration](docs/screenshots/31-landing-ledger.jpg)

## The example: Reva Chhaap, Bagh

The demo is a **fictional** block-print studio in Bagh, a town in Dhar district, Madhya Pradesh. "Bagh Prints of Madhya Pradesh" has been a registered Geographical Indication since 2008 ([Incredible India](https://www.incredibleindia.gov.in/en/madhya-pradesh/bagh-prints-of-madhya-pradesh), [India.gov.in](https://www.india.gov.in/explore-india/odop/details/bagh-prints-of-madhya-pradesh), [Wikipedia](https://en.wikipedia.org/wiki/Bagh_print)). Reva Chhaap does not hold or claim the tag. **All of its pictures are AI-generated samples**, including the "phone photos".

## Try it in three minutes

1. Open [the app](https://tieindorehackathon.vercel.app/app) and choose **See a finished example first**. Check the preview, then **Apply and go live**.
2. Type `Saree ka price 2600 karo` and apply. Then ask `Bagh print table runner 650 rupees per piece add karo`.
3. Press 📷, upload any product photo, pick the product and a scene, press **Make studio photo**, compare, then use it.
4. **Open site**: open a product, drag the slider to compare it with the **Original photo**, add it to the bag and order on WhatsApp. The order appears under **Orders**.
5. Visit **Marketing** (posters, AI writer, printable price list and QR card), **Orders & payments** (orders, UPI ID, payment link) and **Connections**. **Clear chat** starts a fresh conversation; **Your data** has the recovery key and "Delete shop and start over".
6. On the shop, choose **Check it yourself**, press **Verify**, then **Tamper test** and **Verify** again.

Or start from nothing: `Meri Maheshwar mein handloom ki dukaan hai, naam Narmada Weaves hai`.

![Chat beside the live preview](docs/screenshots/03-chat.jpg)

## What works today, and what does not

| Feature | Status |
|---|---|
| Two-way chat that proposes changes, beside a live website preview | Live (`gpt-6-luna`, with built-in rules as a fallback). Claude Opus 5.5 through Claude Code on the team laptop is wired up but **not yet tested with a real Anthropic key** |
| Website: 3 designs, 7 colours, collections, product view, bag, story, gallery, FAQ, contact, search metadata | Live |
| Photo studio: upload, 5 scenes, compare, original kept and shown to buyers | Live (`gpt-image-2.6-flare`) |
| AI cover pictures (labelled as illustrations) and AI writer | Live |
| Posters (3 layouts, 3 sizes), QR code, share screens, Hindi message | Live; you post them |
| Orders, order slips, sales summary, order CSV | Live |
| WhatsApp order message | Live link; the buyer presses send |
| UPI intent to the seller's own ID; seller's own payment page | Live links; **no real payment tested**; payments cannot be confirmed |
| Price list and counter QR card (print or PDF), from Marketing | Live; self-declared, not official forms |
| Signed public record, tamper check, hash-linked change log | Live |
| Amazon Seller Central from the chat: "Mera Amazon store jodo" imports the listings; approved price, stock, title and description changes, and "<product> Amazon par daalo <barcode>", run in a Chrome on the team laptop. Only the demo SKU, never above its MRP; the chat shows the result and a screenshot | Tested end to end with the fake connector. **Not yet run against the real account from the web** |
| 39 other connections (marketplaces, marketing, payments, delivery, government, finance, accounting) | **Placeholders: nothing is sent.** Readiness, official links and some export files are real |
| Marketplace product CSV and ONDC-style catalogue | Export files; not validated against any partner's schema |
| Voice input | Uses the browser's speech service; **not tested** |
| ONDC, marketplace (including Amazon's own API), bank, courier, gateway or government APIs | Not built |
| Neon Postgres storage option | Code present, **not tested** |

## Architecture

```mermaid
flowchart LR
  O[Owner: chat, voice, forms, photos] --> A[Chat engine]
  A --> R1[Rules: simple edits and private details]
  A --> M[Claude Code on the team laptop, or gpt-6-luna]
  M --> S[Screening: price, claim and fact checks]
  R1 --> V[Strict command schema]
  S --> V
  O -->|raw photo| I[gpt-image-2.6-flare studio shot]
  I --> V
  V --> P[Before and after preview]
  P -->|owner applies| B[(Business Passport)]
  B --> L[Hash-linked change log]
  B --- D[(Private object storage: records and pictures)]
  B --> G[Ed25519-signed public record]
  G --> W[Shop website and orders]
  G --> E[Posters, messages, files, documents]
  G --> C[Public verify page]
```

### Guardrails

- The model can only draft commands from a fixed list. One code path changes a record, and it needs approval of the exact preview shown.
- A drafted price must be a number the owner typed. WhatsApp, UPI, payment link, licence numbers, owner name and turnover are read by fixed rules from the owner's own words.
- Questions, "do not…" messages and later plans cannot produce price, stock, removal or publish changes from the model.
- Website writing that adds unstated history or figures, or claims such as GI tag, natural dyes, pure silk, organic or health benefits, is removed. Prices are kept out of written copy so it cannot go stale.
- An AI-styled photo is only accepted together with its original, is labelled, and buyers can view the original.
- A shop can only use pictures it uploaded. File types are read from the bytes.

## Test results (30 November 2026)

- **33 unit tests** and **80 end-to-end checks** (live models; run locally and on the deployed site).
- Browser run of the app, shop, documents and verify page at desktop and phone sizes: no console errors, no sideways scrolling on the phone pages checked.
- Phrase sets, first-line edits such as price, stock, add, remove, theme, plus messages that must change nothing:

| Set | Rules only | Full chat engine (rules + model + screening) |
|---|---|---|
| 1 (30) | 30/30 (not blind) | 30/30 (not blind) |
| 2 (24) | 19/24 (not blind) | 23/24, 0 wrong previews (rules not blind) |
| 3 (20), written before its first run | 12/20, 1 wrong preview | **20/20 on the first run** |

- 11 hostile or risky messages through the full engine: 0 unwanted previews.
- All phrases were written by the same developer who wrote the code, so these are **not independent tests**. Model output varies between runs.

## What it costs to run

Measured in our tests at OpenAI list prices on 30 November 2026: one studio photo about USD 0.033 (about 6 to 12 seconds), one cover picture about USD 0.02. Chat and writing used `gpt-6-luna` (USD 0.10 / 0.50 per million input / output tokens); six sample chat messages averaged about USD 0.00023 each. Claude Opus 5.5 through Claude Code is not yet measured. Daily limits: `LLM_DAILY_LIMIT`, `LLM_IMAGE_DAILY_LIMIT` (per server instance).

## Run it

Needs Node 22.18 or newer.

```bash
npm install
npm run dev                      # http://localhost:3000
npm test && npm run typecheck
npm run build && npm start
node scripts/e2e.mjs http://localhost:3000
node scripts/benchmark.mjs && node scripts/benchmark-blind2.mjs && node scripts/benchmark-set3.mjs
node --env-file=.env.local scripts/benchmark-ai.mjs 3     # uses the model
node --env-file=.env.local scripts/ai-safety.mjs          # uses the model
```

Without keys, the demo shop, forms, simple chat commands, uploads, website, posters and orders still work. For AI, copy `.env.example` to `.env.local` and set `LLM_API_KEY`.

**Claude Code for chat and writing:** on the team laptop, put `WORKER_SECRET` (`openssl rand -hex 32`) and one credential in `worker/.env`, then run `npm run worker`. Claude Code runs with no tools, none of the laptop's settings, sign-ins, MCP servers or plugins, and saves no sessions. When the worker is off, the chat falls back to the built-in rules.

- **Claude plan (Pro or Max), personal use:** run `claude setup-token` and put the token in `worker/.env` as `CLAUDE_CODE_OAUTH_TOKEN`. On the same laptop, set `WORKER_URL=http://127.0.0.1:8787` and the same `WORKER_SECRET` in `.env.local`. For the deployed site, expose the worker with `tailscale funnel --bg --set-path /claude-worker http://127.0.0.1:8787`, and on Vercel set `WORKER_URL` to that address, the same `WORKER_SECRET`, and `CLAUDE_CODE_WORKSPACES` to your own workspace ID (your recovery key up to the dot). Put the same `CLAUDE_CODE_WORKSPACES` in `worker/.env`. Anthropic does not allow a plan to serve other people, so every other workspace gets the built-in rules, and the worker refuses any other workspace that reaches it through a tunnel.
- **Anthropic API key, for everyone:** put `ANTHROPIC_API_KEY` (Claude Console) in `worker/.env` instead, expose the worker the same way, and leave `CLAUDE_CODE_WORKSPACES` unset.

**Amazon Seller Central (same worker):** start the agent Chrome with `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --remote-debugging-port=9222 --user-data-dir=$HOME/.agent-chrome` and sign in to Seller Central India there yourself. In `worker/.env` set `CONNECTOR=amazon`, `SETU_URL` (the website's address), `AMAZON_DEMO_SKU`, `AMAZON_DEMO_MRP` and `CLAUDE_CODE_WORKSPACES`; set the same `AMAZON_DEMO_SKU` and `AMAZON_DEMO_MRP` on the website. Claude drives that Chrome through Playwright MCP (`.mcp.json`) with the `amazon-seller-central` skill, touches only the demo SKU, never prices above its MRP, and stops to ask in the chat on a sign-in, OTP or CAPTCHA. Only workspaces in `CLAUDE_CODE_WORKSPACES` can start Amazon jobs. `CONNECTOR=fake` runs the same loop without a browser.

**Deploy (Vercel):** set `SESSION_SECRET` and `SIGNING_PRIVATE_KEY` (`node scripts/gen-key.mjs`), storage (the five `SETU_S3_*` values, or `DATABASE_URL`) and the `LLM_*` values (still needed for studio photos and cover pictures). Object storage must support conditional writes and keep the bucket private. Set a spending limit with the model provider.

## Limits

- A signature shows a record is unchanged since this platform signed it, not that the details are true.
- Someone with full storage access could rewrite or truncate the change log. An external anchor is future work.
- No accounts. Anyone holding the recovery key controls the workspace, and a key cannot be revoked except by deleting the workspace.
- Anyone can place order requests on a public shop. Rate and AI limits are per server instance. Only the latest 50 orders are kept.
- Picture addresses are unguessable but not password-protected.
- AI restyling can change fine detail of a product. The owner must compare before using it.
- The claim filter matches a list of patterns and can be worded around. It is not a legal review.
- **What goes to the model:** chat messages with recent history and the draft shop details and product list (private fields left out) go to Anthropic through the team laptop when `WORKER_URL` is set, otherwise to OpenAI. Any photo the owner asks to restyle goes to OpenAI. Long numbers, emails and UPI IDs are masked in chat text; names, free text and anything visible in a photo are not. Requests ask OpenAI not to store them; the laptop does not save chat sessions.
- The demo shop shows the team's WhatsApp number publicly.

## Team Spambots

| Member | Role |
|---|---|
| Janesh Kapoor | Team Leader · Product and design |
| Shivam Dwivedi | Full-stack and deployment |
| Tushar Chandra | AI and evaluation |
| Varsha Bhaskar | Research, compliance and testing |
