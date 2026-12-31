import { defaultDocOptions, planFiles } from './docOptions.js';
import { docLanguageOf, docValuesOf } from './docValues.js';
import { buildUseCaseList } from '../useCaseList.js';
import { executiveSummaryOf, runBusiness } from '../reviewFigures.js';
import { strategyContext } from '../v130UseCase.js';
import { valueQuery } from '../valueLedger.js';
import { saveBlob } from '../download.js';

// GR-4 (REQ-632): the run-level Download. One click makes the whole-run file (layout one, every use case of the run) through the existing
// generateDocs path with the default options. The bytes go to the browser, not to the workspace folder. Kinds: xlsx (Catalog), pdf and pptx (Strategy).
export const RUN_DOWNLOADS = [
  { kind: 'xlsx', label: 'Catalog · Excel' },
  { kind: 'pdf', label: 'Strategy · PDF' },
  { kind: 'pptx', label: 'Strategy · PowerPoint' },
];
const MIME = { xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pdf: 'application/pdf', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' };

// The run's use cases are read here, when the item is clicked, with the same read the Review page uses.
export async function runDownload({ kind, sessionId, session, settings, apiFetch, apiPostJson }) {
  const { inspireDatabase, warehouseId } = settings;
  if (!/^\d+$/.test(String(sessionId ?? '').trim())) throw new Error('Pick the run to download first.');
  const where = { inspire_database: inspireDatabase, warehouse_id: warehouseId, session_id: String(sessionId) };
  const { results, session_id: answered } = await apiFetch(`/api/inspire/results?${new URLSearchParams(where)}`);
  if (answered !== undefined && answered !== null && String(answered).trim() !== String(sessionId).trim()) throw new Error('The answer was for another run than the one on screen, so no file was made. Try again.');
  const useCases = buildUseCaseList(results, null);
  if (!useCases.length) throw new Error('This run has no use cases to download yet.');
  const totals = await apiFetch(`/api/inspire/value/totals?${valueQuery(inspireDatabase, warehouseId, { session_id: String(sessionId) })}`).catch(() => null);
  const businessName = runBusiness(session) || results?.business_name || '';
  const options = { ...defaultDocOptions(docLanguageOf(session), useCases.length), kinds: [kind], layout: 'one', businessName };
  const plan = planFiles(options, useCases);
  let made = null;
  const post = async (url, body) => {
    if (url !== '/api/inspire/docs/save') return apiPostJson(url, body);
    made = { name: body.name, base64: body.content_base64 };
    return { path: body.name, name: body.name };
  };
  let failure = '';
  const { generateDocs } = await import('../generateDocs.js');
  await generateDocs({ plan, options, useCases, values: docValuesOf({ totals }), businessName, summary: executiveSummaryOf(results), foundations: results?.foundations || [], folder: '', post,
    inspireDatabase, warehouseId, sessionId, levelNames: strategyContext(results).levelNames, onFile: (_name, state, message) => { if (state === 'failed') failure = message; } });
  if (!made) throw new Error(failure || 'The file could not be made.');
  const bin = atob(made.base64);
  saveBlob(new Blob([Uint8Array.from(bin, (c) => c.charCodeAt(0))], { type: MIME[kind] }), made.name);
}
