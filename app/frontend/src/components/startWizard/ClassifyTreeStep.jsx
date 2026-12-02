// d2 (REQ-587 W4, REQ-589): the classification tree step. The App classifies the catalogs, their schemas and their tables from names and
// comments only; every node shows in or out, its reason and (when out) its table count. A checkbox overrides one node. The totals line
// reads "N in, M out, Overrides: K" and the exclusions go to draft.tree (G2 plan shape). Logic: lib/classifyTree.js.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Database, FolderTree, Table2 } from 'lucide-react';
import { DATA_CHOOSE } from '../../lib/startWizard';
import { evaluateTree, exportExclusions, setNode, totalsLine } from '../../lib/classifyTree';
import { postOf } from '../../lib/matchClient';
import BusyNote, { useServerCount } from '../BusyNote';
import { newSessionId } from '../../lib/runState';
import { PlainMessage } from '../TechnicalDetails';

const plural = (n) => `${n} table${n === 1 ? '' : 's'}`;
const ICON = { catalog: Database, schema: FolderTree, table: Table2 };
const INDENT = { catalog: 'ps-0', schema: 'ps-6', table: 'ps-12' };

export default function ClassifyTreeStep({ draft, setDraft, settings, onReady }) {
  const warehouseId = settings?.warehouseId || '';
  const scope = Array.isArray(draft?.catalogs) ? draft.catalogs : [];
  const picks = draft?.dataChoice === DATA_CHOOSE && Array.isArray(draft.chosen) ? draft.chosen : null;
  const scopeKey = [...scope, ...(picks || [])].join('\n');
  // The answer and the overrides live in the draft (draft.treeResult, draft.treeOverrides, draft.treeScope), so coming back to this step for the same scope
  // shows them again and asks nothing; the shell reads the tables from them.
  const treeScope = `${warehouseId}\n${scopeKey}`;
  const kept = draft?.treeScope === treeScope && draft.treeResult ? draft : null;
  const [result, setAnswer] = useState(kept ? kept.treeResult : null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [progressId, setProgressId] = useState('');
  const count = useServerCount(settings, progressId);
  const [overrides, setOverrides] = useState(kept?.treeOverrides || {});
  const [open, setOpen] = useState({});
  const asked = useRef({ key: '', promise: null });
  const fromDraft = useRef(Boolean(kept));

  useEffect(() => {
    let cancelled = false;
    if (fromDraft.current && attempt === 0) return undefined;
    setError('');
    // apiFetch is GET only; the classification is a POST (lib/matchClient postOf, the wizard's JSON POST). One request per key, so a
    // remount of the same step (React StrictMode) reuses the call in flight instead of classifying twice.
    const key = `${warehouseId}\n${scopeKey}\n${attempt}`;
    if (asked.current.key !== key) {
      const progress_id = newSessionId();
      setProgressId(progress_id);
      asked.current = { key, promise: postOf(settings)('/api/inspire/scope/classify', { warehouse_id: warehouseId, progress_id, ...(scope.length ? { catalogs: scope } : {}), ...(picks && picks.length ? { picks } : {}) }) };
    }
    asked.current.promise
      .then((data) => { if (!cancelled) { fromDraft.current = false; setAnswer(data); setOverrides({}); } })
      .catch((err) => { if (!cancelled) setError(err.message || 'The catalogs could not be classified.'); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings?.token, settings?.databricksHost, warehouseId, scopeKey, attempt]);

  const evaluated = useMemo(() => (result ? evaluateTree(result, overrides) : null), [result, overrides]);

  // The draft is written in the same event as the click (never one render later), and once when the classification arrives.
  useEffect(() => {
    if (result && !fromDraft.current) setDraft({ tree: exportExclusions(result, {}), treeResult: result, treeOverrides: {}, treeScope });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);
  useEffect(() => { onReady?.(Boolean(result)); }, [onReady, result]);

  const toggle = (n) => {
    const next = setNode(result, overrides, n.fqn, !n.in);
    setOverrides(next);
    setDraft({ tree: exportExclusions(result, next), treeOverrides: next });
  };
  // Select all / Deselect all: every node in, or every catalog out (its schemas and tables go out with it).
  const everyFqn = [];
  const collect = (list) => list.forEach((n) => { everyFqn.push(n.fqn); collect(n.children || []); });
  if (result) collect(result.catalogs || []);
  const setAll = (inn) => {
    const next = (inn ? everyFqn : (result.catalogs || []).map((c) => c.fqn)).reduce((acc, fqn) => setNode(result, acc, fqn, inn), {});
    setOverrides(next);
    setDraft({ tree: exportExclusions(result, next), treeOverrides: next });
  };
  // The Out list: every table Inspire (or the user) left out, searchable; a tick brings one back In with its parents.
  const [find, setFind] = useState('');
  const outTables = [];
  const gather = (list) => list.forEach((n) => { if (n.level === 'table' && !n.in) outTables.push(n); gather(n.children); });
  if (evaluated) gather(evaluated.nodes);
  const shownOut = outTables.filter((n) => n.fqn.toLowerCase().includes(find.trim().toLowerCase()));
  const rows = [];
  const flatten = (list) => list.forEach((n) => {
    rows.push(n);
    if (open[n.fqn]) flatten(n.children);
  });
  if (evaluated) flatten(evaluated.nodes);

  return (
    <section data-wiz-step="tree" className="space-y-4">
      <p className="text-sm text-text-secondary">Inspire sorted your catalogs, schemas and tables from their names and comments. Tick what should be in and untick what should be out. A node it was unsure about is kept.</p>
      {!result && !error && <BusyNote bar done={count.done} total={count.total} text="Classifying your catalogs" hint="This step takes about a minute." className="text-sm text-text-secondary" />}
      {error && (
        <div role="alert" className="text-sm text-error-fg">
          <PlainMessage as="span" text={error} />{' '}
          <button type="button" className="underline" onClick={() => { setAnswer(null); setAttempt((n) => n + 1); }}>Try again</button>
        </div>
      )}
      {result && result.partial && <p data-tree-partial className="text-sm text-text-secondary">{result.partial_note || 'Some nodes are not classified yet and are kept.'}</p>}
      {evaluated && (
        <>
          <p data-tree-totals aria-live="polite" className="text-sm font-medium text-text-primary">{totalsLine(evaluated.totals)}</p>
          {evaluated.warnings.map((w) => <p key={w.fqn} data-tree-warning role="status" className="text-sm text-warning-fg">{w.text}</p>)}
          {rows.length === 0 && <p className="text-sm text-text-secondary">No catalogs found. Check that the App can read your catalogs.</p>}
          <div className="flex gap-2">
            <button type="button" className="rounded border border-border px-2 py-1 text-sm" onClick={() => setAll(true)}>Select all</button>
            <button type="button" className="rounded border border-border px-2 py-1 text-sm" onClick={() => setAll(false)}>Deselect all</button>
          </div>
          <ul className="space-y-1">
            {rows.map((n) => { const Icon = ICON[n.level] || Table2; return (
              <li key={n.fqn} data-tree-node={n.fqn} className={`flex flex-wrap items-center gap-2 rounded border border-border px-2 py-1 text-sm ${INDENT[n.level] || ''}`}>
                {n.children.length > 0
                  ? <button type="button" data-tree-expand={n.fqn} aria-expanded={Boolean(open[n.fqn])} aria-label={`${open[n.fqn] ? 'Collapse' : 'Expand'} ${n.fqn}`} className="w-5 text-text-secondary"
                    onClick={() => setOpen((prev) => ({ ...prev, [n.fqn]: !prev[n.fqn] }))}>{open[n.fqn] ? '▾' : '▸'}</button>
                  : <span className="w-5" />}
                <input type="checkbox" aria-label={`Include ${n.fqn}`} checked={n.in} ref={(el) => { if (el) el.indeterminate = Boolean(n.partial); }} aria-checked={n.partial ? 'mixed' : n.in} onChange={() => toggle(n)} />
                <Icon size={14} aria-hidden className="text-db-red-fg" />
                <span className="font-medium text-text-primary">{n.name}</span>
                <span data-tree-state>{n.in ? (n.partial ? `In, ${n.partial}` : 'In') : 'Out'}</span>
                {n.level !== 'table' && <span data-tree-count className="text-text-secondary">{plural(n.tables)}</span>}
                <span data-tree-reason className="text-text-secondary">{n.reason}</span>
              </li>
            ); })}
          </ul>
          <div data-tree-out="" className="space-y-2">
            <h3 className="text-sm font-semibold text-text-primary">Left out ({outTables.length} table{outTables.length === 1 ? '' : 's'})</h3>
            <input dir="auto" type="search" aria-label="Search the tables left out" placeholder="Search the tables left out" value={find} onChange={(e) => setFind(e.target.value)} className="w-full rounded border border-border px-2 py-1 text-sm" />
            {shownOut.length === 0 && <p className="text-sm text-text-secondary">{outTables.length ? 'No table left out matches.' : 'Nothing is left out.'}</p>}
            <ul className="space-y-1">
              {shownOut.map((n) => (
                <li key={n.fqn} data-tree-out-row={n.fqn} className="flex flex-wrap items-center gap-2 rounded border border-border px-2 py-1 text-sm">
                  <input type="checkbox" aria-label={`Bring back ${n.fqn}`} checked={false} onChange={() => toggle(n)} />
                  <span className="font-medium text-text-primary">{n.fqn}</span>
                  <span className="text-text-secondary">{n.reason}</span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </section>
  );
}
