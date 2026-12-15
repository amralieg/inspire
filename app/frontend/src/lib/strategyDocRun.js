// C24 (RC7-B-13, REQ-121): when the strategy document is needed and the hook that builds it. REQ-806: this file holds nothing heavy, so the Review page loads it
// without the PDF generator; the build itself (strategyDoc.js: agent PDF, layout, save) is imported when a document is actually needed.
import { useCallback, useEffect, useRef, useState } from 'react';
import { hasStrategyDocument, artifactTreeFiles, sessionOwnFiles } from './artifactFiles.js';
import { sessionFailed, sessionFinished } from './monitorState.js';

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
      const { saveStrategyDoc } = await import('./strategyDoc.js');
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
