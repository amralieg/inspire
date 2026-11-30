// C24 (RC7-B-13, REQ-121): the run's strategy document, built by the App when Results opens a finished run that lists none.
// One PDF with every use case, grouped by strategy objective (no objective: "Other use cases"), made with the same agent PDF generator as
// Generate docs (C25, REQ-559: the objectives take the place of the domains) and saved once through the docs save route.
// There is no agent writer and no button (the FX-116 guards stay).
import { useCallback, useEffect, useRef, useState } from 'react';
import { agentPdfSvgs, buildAgentPdf } from './docgen/agentPdf.js';
import { markNewDocs, svgToPng, toBase64 } from './generateDocs.js';
import { hasStrategyDocument, artifactTreeFiles } from './artifactFiles.js';
import { sessionFailed, sessionFinished } from './monitorState.js';
import { strategyGoals, v130View } from './v130UseCase.js';

export const OTHER_USE_CASES = 'Other use cases';

// The objective of a use case: the last segment of the first strategy path it is aligned to ('' when it has none).
export const objectiveOf = (uc) => strategyGoals(v130View(uc))[0]?.name || '';

// Use cases grouped by objective in first-seen order; those with no objective come last.
export function groupByObjective(useCases) {
  const groups = new Map();
  const none = [];
  for (const uc of useCases || []) {
    const name = objectiveOf(uc);
    if (!name) { none.push(uc); continue; }
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(uc);
  }
  const out = [...groups].map(([name, items]) => ({ name, items }));
  if (none.length) out.push({ name: OTHER_USE_CASES, items: none });
  return out;
}

// RC3-W4b-02: the strategy document is business-only. A "'a.b' schema" phrase goes, and a sentence that names one of the use case's tables goes (the Shared data foundations page, which lists tables and joins, is left out).
const SCHEMA_RE = /\s*(?:\b(?:in|from|using|on|of)\s+)?(?:the\s+)?['"`]?\b\w+\.\w+['"`]?\s+(?:schema|catalog|database)\b/gi;
export function businessOnlyUseCase(uc) {
  const tables = String(uc?.['Tables Involved'] ?? '').split(/[,;]/).map((t) => t.trim().split('.').pop().replace(/[_\s]+/g, '[_ ]')).filter(Boolean);
  const tableRe = tables.length ? new RegExp(`\\b(?:${tables.join('|')})\\b`, 'i') : null;
  const clean = (v) => String(v).replace(SCHEMA_RE, '').split(/(?<=[.!?])\s+/).filter((x) => !(tableRe && tableRe.test(x))).join(' ');
  return Object.fromEntries(Object.entries(uc || {}).map(([k, v]) => [k, typeof v === 'string' && k !== 'Tables Involved' ? clean(v) : v]));
}
const businessArgs = (a) => ({ ...a, useCases: (a.useCases || []).map(businessOnlyUseCase), foundations: [] });

// Every page of the strategy document as an SVG string: the agent PDF with one opener per objective (in place of the domains),
// each followed by the cards of its use cases.
export function strategyPagesSvg({ businessName, useCases, values, summary, foundations }) {
  return agentPdfSvgs({ ...businessArgs({ businessName, useCases, values, summary, foundations }), groups: groupByObjective, groupLabelKey: 'objective_label' });
}

export const strategyFileName = (businessName) => `${String(businessName || 'inspire').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'inspire'}_strategy.pdf`;

// True when the run is finished and well, has use cases, and every listing is read and shows no strategy PDF.
export function strategyDocNeeded({ session, useCases, rootFiles, tree }) {
  if (!sessionFinished(session) || sessionFailed(session)) return false;
  if (!Array.isArray(useCases) || useCases.length === 0) return false;
  if (!Array.isArray(rootFiles)) return false;
  const loaded = (dir) => tree?.[dir.path] && !tree[dir.path].loading;
  const folders = [];
  const walk = (files) => { for (const f of files || []) if (f?.is_directory) { folders.push(f); if (loaded(f)) walk(tree[f.path].files); } };
  walk(rootFiles);
  if (!folders.every(loaded)) return false;
  return !hasStrategyDocument(artifactTreeFiles(rootFiles, tree));
}

export async function saveStrategyDoc({ post, folder, businessName, useCases, values, summary, foundations, inspireDatabase, warehouseId, sessionId }) {
  const bytes = await buildAgentPdf({ ...businessArgs({ businessName, useCases, values, summary, foundations }), groups: groupByObjective, groupLabelKey: 'objective_label' }, svgToPng);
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
