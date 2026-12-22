// C24 (RC7-B-13, REQ-121): the run's strategy document, built by the App when Results opens a finished run that lists none.
// One PDF with every use case, grouped by domain as Review is, made with the same agent PDF generator as Strategy Docs (REQ-559) and saved
// once through the docs save route. RC11D-C2-03: not grouped by strategy objective, which put the objectives on the cover as domains.
// There is no agent writer and no button (the FX-116 guards stay).
import { agentPdfSvgs, buildAgentPdf } from './docgen/agentPdf.js';
import { markNewDocs, svgToPng, toBase64 } from './generateDocs.js';
import { strategyFileName } from './strategyDocRun.js';

// Every page of the strategy document as an SVG string: the agent PDF with one opener per domain, each followed by the cards of its use cases.
export function strategyPagesSvg({ businessName, useCases, values, summary, foundations }) {
  return agentPdfSvgs({ businessName, useCases, values, summary, foundations });
}

export { strategyFileName, strategyDocNeeded, useStrategyDocument } from './strategyDocRun.js';

export async function saveStrategyDoc({ post, folder, businessName, useCases, values, summary, foundations, inspireDatabase, warehouseId, sessionId }) {
  const bytes = await buildAgentPdf({ businessName, useCases, values, summary, foundations }, svgToPng);
  // No use_case_ids: this document does not mark any use case as documented.
  const name = strategyFileName(businessName);
  const saved = await post('/api/inspire/docs/save', {
    inspire_database: inspireDatabase, warehouse_id: warehouseId, session_id: String(sessionId), folder, name, content_base64: toBase64(bytes),
  });
  // REQ-121 + FX-115: like every file the App generates, the strategy PDF is marked NEW in Assets.
  markNewDocs(sessionId, [saved?.path || `${folder}/${name}`]);
}

