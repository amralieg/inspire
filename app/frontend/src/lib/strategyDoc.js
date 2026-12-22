// C24 (RC7-B-13, REQ-121): the run's strategy document, built by the App when Results opens a finished run that lists none.
// One PDF with every use case, grouped by domain as Review is, made with the same agent PDF generator as Strategy Docs (REQ-559) and saved
// once through the docs save route. RC11D-C2-03: not grouped by strategy objective, which put the objectives on the cover as domains.
// There is no agent writer and no button (the FX-116 guards stay).
import { useCallback, useEffect, useRef, useState } from 'react';
import { agentPdfSvgs, buildAgentPdf } from './docgen/agentPdf.js';
import { generateDocs, markNewDocs, svgToPng, toBase64 } from './generateDocs.js';
import { defaultDocOptions, planFiles } from './docgen/docOptions.js';
import { hasStrategyDocument, hasUseCaseWorkbook, artifactTreeFiles, sessionOwnFiles } from './artifactFiles.js';
import { sessionFailed, sessionFinished } from './monitorState.js';

// Every page of the strategy document as an SVG string: the agent PDF with one opener per domain, each followed by the cards of its use cases.
export function strategyPagesSvg({ businessName, useCases, values, summary, foundations }) {
  return agentPdfSvgs({ businessName, useCases, values, summary, foundations });
}

export const strategyFileName = (businessName) => `${String(businessName || 'inspire').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'inspire'}_strategy.pdf`;

// The run's own listed files once the run is finished and well, has use cases, and every listing is read; null before that.
function readRunFiles({ session, useCases, rootFiles, tree }) {
  if (!sessionFinished(session) || sessionFailed(session)) return null;
  if (!Array.isArray(useCases) || useCases.length === 0) return null;
  if (!Array.isArray(rootFiles)) return null;
  const loaded = (dir) => tree?.[dir.path] && !tree[dir.path].loading;
  const folders = [];
  const walk = (files) => { for (const f of sessionOwnFiles(files || [], session?.session_id)) if (f?.is_directory) { folders.push(f); if (loaded(f)) walk(tree[f.path].files); } };
  walk(rootFiles);
  if (!folders.every(loaded)) return null;
  return sessionOwnFiles(artifactTreeFiles(rootFiles, tree), session?.session_id);
}

export const strategyDocNeeded = (args) => { const files = readRunFiles(args); return files != null && !hasStrategyDocument(files); };

// REQ-135: the use case Excel is made by default with the strategy PDF, so a finished run that lists no workbook needs one.
export const useCaseWorkbookNeeded = (args) => { const files = readRunFiles(args); return files != null && !hasUseCaseWorkbook(files); };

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

export async function saveUseCaseWorkbook({ post, folder, businessName, useCases, values, summary, foundations, inspireDatabase, warehouseId, sessionId, build }) {
  const options = { ...defaultDocOptions('English', useCases.length), businessName, kinds: ['xlsx'] };
  const plan = planFiles(options, useCases);
  // No use_case_ids: like the strategy PDF, this workbook does not mark any use case as documented.
  const unmarked = (url, body) => post(url, url === '/api/inspire/docs/save' ? { ...body, use_case_ids: undefined } : body);
  const saved = await generateDocs({ plan, options, useCases, values, businessName, summary, foundations, folder, post: unmarked, inspireDatabase, warehouseId, sessionId, build,
    onFile: (name, state, message) => { if (state === 'failed') throw new Error(message || `${name} failed`); } });
  markNewDocs(sessionId, saved);
}

// One build per run folder at a time and one save per run folder for the page's life, across re-renders and tabs of this page.
const inFlight = new Set();
const saved = new Set();

// Returns { state: 'idle' | 'building' | 'failed', retry }.
export function useStrategyDocument({ enabled, session, sessionId, folder, useCases, values, businessName, summary, foundations, rootFiles, tree, post, inspireDatabase, warehouseId, onSaved }) {
  const [state, setState] = useState('idle');
  const latest = useRef({});
  latest.current = { post, folder, businessName, useCases, values, summary, foundations, inspireDatabase, warehouseId, sessionId, onSaved };
  const key = `${sessionId}|${folder}`;
  const ready = enabled && Boolean(folder) && Boolean(post);
  const pdfNeeded = ready && strategyDocNeeded({ session, useCases, rootFiles, tree });
  const xlsxNeeded = ready && useCaseWorkbookNeeded({ session, useCases, rootFiles, tree });
  const needed = pdfNeeded || xlsxNeeded;

  const run = useCallback(async () => {
    const makers = [['pdf', pdfNeeded, saveStrategyDoc], ['xlsx', xlsxNeeded, saveUseCaseWorkbook]].filter(([kind, want]) => want && !inFlight.has(`${key}|${kind}`) && !saved.has(`${key}|${kind}`));
    if (!makers.length) return;
    setState('building');
    try {
      for (const [kind, , save] of makers) {
        inFlight.add(`${key}|${kind}`);
        try { await save(latest.current); saved.add(`${key}|${kind}`); } finally { inFlight.delete(`${key}|${kind}`); }
      }
      setState('idle');
      latest.current.onSaved?.();
    } catch {
      setState('failed');
    }
  }, [key, pdfNeeded, xlsxNeeded]);

  const failedOnce = useRef('');
  useEffect(() => {
    if (needed && failedOnce.current !== key) run();
  }, [needed, key, run]);
  useEffect(() => { if (state === 'failed') failedOnce.current = key; }, [state, key]);

  const retry = useCallback(() => { failedOnce.current = ''; run(); }, [run]);
  return { state: needed || state !== 'idle' ? state : 'idle', retry };
}
