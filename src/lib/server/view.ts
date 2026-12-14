import "server-only";
import { draftPassport, missingForPublish, toPublicRecord } from "../actions.ts";
import { imageModelName } from "../ai-images.ts";
import { checklist, RULES_REVIEWED } from "../compliance.ts";
import { hindiText, marketplaceCsv, ondcStyleCatalogue, ordersCsv, socialCaption, whatsappText } from "../exports.ts";
import { findBreak } from "../ledger.ts";
import { channelsFor } from "../channels.ts";
import { modelName } from "../llm.ts";
import type { Workspace } from "../schema.ts";

export function view(ws: Workspace, origin: string) {
  const storeUrl = `${origin}/s/${ws.slug}`;
  const record = ws.published?.record;
  const { id: _private, ...rest } = ws;
  const draft = draftPassport(ws);
  const absolute = (path?: string) => (path ? origin + path : undefined);
  return {
    ...rest,
    /** Newest first. Job input stays on the server; the app polls this every 2 s, so only recent steps ride along. */
    jobs: [...(ws.jobs ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(({ id, kind, productId, status, steps, result, createdAt }) => ({ id, kind, productId, status, steps: steps.slice(-5), result, createdAt })),
    storeUrl,
    draft,
    /** What the website would look like if the waiting changes were applied. */
    previewRecord: toPublicRecord(ws.slug, ws.version, draft, new Date(0).toISOString()),
    channels: channelsFor(ws.passport),
    model: modelName(ws.id),
    imageModel: imageModelName(),
    progress: ws.progress ?? {},
    sandbox: ws.sandbox ?? {},
    media: ws.media ?? [],
    checklist: checklist(ws.passport.business),
    rulesReviewed: RULES_REVIEWED,
    missing: missingForPublish(draft),
    ledgerBrokenAt: findBreak(ws.ledger),
    exports: record ? {
      whatsapp: whatsappText(record, storeUrl),
      social: socialCaption(record, storeUrl),
      hindi: hindiText(record, storeUrl),
      ondc: JSON.stringify(ondcStyleCatalogue(record, absolute), null, 2),
      csv: marketplaceCsv(record, absolute),
      orders: ordersCsv(ws.orders),
    } : null,
  };
}
export type WorkspaceView = ReturnType<typeof view>;
