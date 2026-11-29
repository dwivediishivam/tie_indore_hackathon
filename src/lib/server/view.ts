import "server-only";
import { missingForPublish } from "../actions.ts";
import { checklist, RULES_REVIEWED } from "../compliance.ts";
import { hindiText, marketplaceCsv, ondcStyleCatalogue, socialCaption, whatsappText } from "../exports.ts";
import { findBreak } from "../ledger.ts";
import { channelsFor } from "../channels.ts";
import { imageModelName, modelName } from "../llm.ts";
import type { Workspace } from "../schema.ts";

export function view(ws: Workspace, origin: string) {
  const storeUrl = `${origin}/s/${ws.slug}`;
  const record = ws.published?.record;
  const { id: _private, ...rest } = ws;
  return {
    ...rest,
    storeUrl,
    channels: channelsFor(ws.passport),
    model: modelName(),
    imageModel: imageModelName(),
    progress: ws.progress ?? {},
    checklist: checklist(ws.passport.business),
    rulesReviewed: RULES_REVIEWED,
    missing: missingForPublish(ws.passport),
    ledgerBrokenAt: findBreak(ws.ledger),
    exports: record ? {
      whatsapp: whatsappText(record, storeUrl),
      social: socialCaption(record, storeUrl),
      hindi: hindiText(record, storeUrl),
      ondc: JSON.stringify(ondcStyleCatalogue({ ...record, banner: undefined, products: record.products.map(({ photo: _p, ...p }) => p) }), null, 2),
      csv: marketplaceCsv(record),
    } : null,
  };
}
export type WorkspaceView = ReturnType<typeof view>;
