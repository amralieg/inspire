// C24 (RC7-B-13, REQ-121): the run's strategy document, built by the App when Results opens a finished run that lists none.
// One PDF with every use case, grouped by domain as Review is, made with the same agent PDF generator as Strategy Docs (REQ-559) and saved
// once through the docs save route. RC11D-C2-03: not grouped by strategy objective, which put the objectives on the cover as domains.
// There is no agent writer and no button (the FX-116 guards stay).
import { useCallback, useEffect, useRef, useState } from 'react';
import { agentPdfSvgs, buildAgentPdf } from './docgen/agentPdf.js';
import { markNewDocs, svgToPng, toBase64 } from './generateDocs.js';
import { hasStrategyDocument, artifactTreeFiles, sessionOwnFiles } from './artifactFiles.js';
import { sessionFailed, sessionFinished } from './monitorState.js';
export { strategyDocEnabled } from './strategyDocEnabled.js';

// Every page of the strategy document as an SVG string: the agent PDF with one opener per domain, each followed by the cards of its use cases.
export function strategyPagesSvg({ businessName, useCases, values, summary, foundations }) {
  return agentPdfSvgs({ businessName, useCases, values, summary, foundations });
}

export const strategyFileName = (businessName) => `${String(businessName || 'inspire').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'inspire'}_strategy.pdf`;

// True when the run is finished and well, has use cases, and every listing is read and shows no strategy PDF.
export function strategyDocNeeded({ session, useCases, rootFiles, tree }) {
  if (!sessionFinished(session) || sessionFailed(session)) return false;
  if (!Array.isArray(useCases) || useCases.length === 0) return false;
  if (!Array.isArray(rootFiles)) return false;
  const loaded = (dir) => tree?.[dir.path] && !tree[dir.path].loading;
  const folders = [];
  const walk = (files) => { for (const f of sessionOwnFiles(files || [], session?.session_id)) if (f?.is_directory) { folders.push(f); if (loaded(f)) walk(tree[f.path].files); } };
  walk(rootFiles);
  if (!folders.every(loaded)) return false;
  return !hasStrategyDocument(sessionOwnFiles(artifactTreeFiles(rootFiles, tree), session?.session_id));
}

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

// One build per run folder at a time and one save per run folder for the page's life, across re-renders and tabs of this page.
const inFlight = new Set();
const saved = new Set();

// Returns { state: 'idle' | 'building' | 'failed', retry }.
export function useStrategyDocument({ enabled, session, sessionId, folder, useCases, values, businessName, summary, foundations, rootFiles, tree, post, inspireDatabase, warehouseId, onSaved }) {
  const [state, setState] = useState('idle');
  const latest = useRef({});
  latest.current = { post, folder, businessName, useCases, values, summary, foundations, inspireDatabase, warehouseId, sessionId, onSaved };
  const key = `${sessionId}|${folder}`;
  const needed = enabled && Boolean(folder) && Boolean(post) && strategyDocNeeded({ session, useCases, rootFiles, tree });

  const run = useCallback(async () => {
    if (inFlight.has(key) || saved.has(key)) return;
    inFlight.add(key);
    setState('building');
    try {
      await saveStrategyDoc(latest.current);
      saved.add(key);
      setState('idle');
      latest.current.onSaved?.();
    } catch {
      setState('failed');
    } finally {
      inFlight.delete(key);
    }
  }, [key]);

  const failedOnce = useRef('');
  useEffect(() => {
    if (needed && failedOnce.current !== key) run();
  }, [needed, key, run]);
  useEffect(() => { if (state === 'failed') failedOnce.current = key; }, [state, key]);

  const retry = useCallback(() => { failedOnce.current = ''; run(); }, [run]);
  return { state: needed || state !== 'idle' ? state : 'idle', retry };
}
