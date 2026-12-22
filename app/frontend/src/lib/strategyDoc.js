// C24 (RC7-B-13, REQ-121): the run's strategy document, built by the App when Results opens a finished run that lists none.
// One PDF with every use case, grouped by domain as Review is, made with the same agent PDF generator as Strategy Docs (REQ-559) and saved
// once through the docs save route. RC11D-C2-03: not grouped by strategy objective, which put the objectives on the cover as domains.
// There is no agent writer and no button (the FX-116 guards stay).
import { useCallback, useEffect, useRef, useState } from 'react';
import { agentPdfSvgs, buildAgentPdf } from './docgen/agentPdf.js';
import { markNewDocs, svgToPng, toBase64 } from './generateDocs.js';
import { hasStrategyDocument, artifactTreeFiles, fileExtension, sessionOwnFiles } from './artifactFiles.js';
import { sessionFailed, sessionFinished } from './monitorState.js';

// Every page of the strategy document as an SVG string: the agent PDF with one opener per domain, each followed by the cards of its use cases.
export function strategyPagesSvg({ businessName, useCases, values, summary, foundations }) {
  return agentPdfSvgs({ businessName, useCases, values, summary, foundations });
}

export const strategyFileName = (businessName) => `${String(businessName || 'inspire').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'inspire'}_strategy.pdf`;

export const useCasesExcelName = (businessName) => strategyFileName(businessName).replace(/_strategy\.pdf$/, '_use_cases.xlsx');

function listedRunFiles({ session, useCases, rootFiles, tree }) {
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

// True when the run is finished and well, has use cases, and every listing is read and shows no strategy PDF.
export function strategyDocNeeded(run) {
  const files = listedRunFiles(run);
  return Boolean(files) && !hasStrategyDocument(files);
}

// REQ-135: the same run also gets the use case Excel when no Excel is listed.
export function useCasesExcelNeeded(run) {
  const files = listedRunFiles(run);
  return Boolean(files) && !files.some((f) => f && !f.is_directory && fileExtension(f) === 'xlsx');
}

async function saveDoc({ post, folder, inspireDatabase, warehouseId, sessionId }, name, bytes) {
  // No use_case_ids: a default document does not mark any use case as documented.
  const saved = await post('/api/inspire/docs/save', {
    inspire_database: inspireDatabase, warehouse_id: warehouseId, session_id: String(sessionId), folder, name, content_base64: toBase64(bytes),
  });
  // REQ-121 + FX-115: like every file the App generates, a default document is marked NEW in Assets.
  markNewDocs(sessionId, [saved?.path || `${folder}/${name}`]);
}

export async function saveStrategyDoc(doc) {
  const { businessName, useCases, values, summary, foundations } = doc;
  await saveDoc(doc, strategyFileName(businessName), await buildAgentPdf({ businessName, useCases, values, summary, foundations }, svgToPng));
}

export async function saveUseCasesExcel(doc) {
  const { buildUseCasesXlsx } = await import('./docgen/xlsxDoc.js');
  const blob = await buildUseCasesXlsx(doc.useCases, doc.values, doc.businessName, null, 'xlsx', { sessionId: doc.sessionId });
  await saveDoc(doc, useCasesExcelName(doc.businessName), new Uint8Array(await blob.arrayBuffer()));
}

// One build per run folder at a time and one save per run folder for the page's life, across re-renders and tabs of this page.
const inFlight = new Set();
const saved = new Set();

// Returns { state: 'idle' | 'building' | 'failed', retry }.
export function useStrategyDocument({ enabled, session, sessionId, folder, useCases, values, businessName, summary, foundations, rootFiles, tree, post, inspireDatabase, warehouseId, onSaved }) {
  const [state, setState] = useState('idle');
  const latest = useRef({});
  const key = `${sessionId}|${folder}`;
  const ready = enabled && Boolean(folder) && Boolean(post);
  const pdfNeeded = ready && strategyDocNeeded({ session, useCases, rootFiles, tree });
  const xlsxNeeded = ready && useCasesExcelNeeded({ session, useCases, rootFiles, tree });
  const needed = pdfNeeded || xlsxNeeded;
  latest.current = { post, folder, businessName, useCases, values, summary, foundations, inspireDatabase, warehouseId, sessionId, onSaved, pdfNeeded, xlsxNeeded };

  const run = useCallback(async () => {
    if (inFlight.has(key) || saved.has(key)) return;
    inFlight.add(key);
    setState('building');
    try {
      const doc = latest.current;
      for (const [kind, needs, save] of [['pdf', doc.pdfNeeded, saveStrategyDoc], ['xlsx', doc.xlsxNeeded, saveUseCasesExcel]]) {
        if (needs && !saved.has(`${key}|${kind}`)) { await save(doc); saved.add(`${key}|${kind}`); }
      }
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
