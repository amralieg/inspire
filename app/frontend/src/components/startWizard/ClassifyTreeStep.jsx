// d2 (REQ-587 W4, REQ-589): the classification tree step. c27 sw1a (REQ-636..638): two lists side by side, Included and Excluded, grouped by catalog;
// a tick selects, "Exclude selected" / "Include selected" moves. The old single tree and Left out list are gone. The App classifies the catalogs, their schemas and their tables from names and
// comments only; every node shows in or out, its reason and (when out) its table count. A checkbox overrides one node. The totals line
// reads "N in, M out, K changed by you" and the exclusions go to draft.tree (G2 plan shape). Logic: lib/classifyTree.js.
import { useEffect, useMemo, useRef, useState } from 'react';
import { DATA_CHOOSE } from '../../lib/startWizard';
import { classifyReady, evaluateTree, exportExclusions, mergeRest, pendingTops, setNode, smallerBatch, stopPending, totalsLine, unreadableCatalogs } from '../../lib/classifyTree';
import { postOf } from '../../lib/matchClient';
import BusyNote, { useServerCount } from '../BusyNote';
import { newSessionId } from '../../lib/runState';
import { PlainMessage } from '../TechnicalDetails';
import UcIcon from '../UcIcon';
import RequestAccessBar from '../RequestAccessBar';

const plural = (n) => `${n} table${n === 1 ? '' : 's'}`;
const INDENT = { catalog: 'ps-0', schema: 'ps-6', table: 'ps-12' };
const below = (a, b) => b.startsWith(`${a}.`);
const minutesText = (n) => `${n} more minute${n === 1 ? '' : 's'}`;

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
  const [resting, setResting] = useState(0); // nodes still not sorted while the follow-up calls run
  const [minutes, setMinutes] = useState(null); // REQ-785: from the pace measured across the follow-up calls; null until the first one ends
  const stop = useRef({ stopped: false, cur: null });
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
      asked.current = { key, promise: postOf(settings)('/api/inspire/scope/classify', { warehouse_id: warehouseId, progress_id, ...(scope.length ? { catalogs: scope } : {}), ...(picks && picks.length ? { picks } : {}), ...(picks ? { chosen: true } : {}) }) };
    }
    asked.current.promise
      .then(async (data) => {
        if (cancelled) return;
        fromDraft.current = false; setAnswer(data); setOverrides({});
        // A partial answer is finished by follow-up calls on the nodes it left (each call ends before the proxy limit, none is capped in number); a call that sorts nothing new ends the loop.
        let cur = data;
        stop.current = { stopped: false, cur };
        const t0 = Date.now();
        const first = pendingTops(cur).length;
        let batch = 300;
        try {
          while (!cancelled && !stop.current.stopped) {
            const rest = pendingTops(cur);
            if (!rest.length) break;
            setResting(rest.length);
            const more = await postOf(settings)('/api/inspire/scope/classify', { warehouse_id: warehouseId, progress_id: newSessionId(), ...(scope.length ? { catalogs: scope } : {}), picks: rest, ...(batch < 300 ? { batch } : {}), ...(picks ? { chosen: true } : {}) });
            if (stop.current.stopped) break;
            const next = mergeRest(cur, more);
            const same = pendingTops(next).join('\n') === rest.join('\n');
            const left = pendingTops(next).length;
            const perSecond = (first - left) / Math.max(1, (Date.now() - t0) / 1000);
            setMinutes(perSecond > 0 ? Math.max(1, Math.ceil(left / perSecond / 60)) : null);
            cur = next;
            stop.current.cur = next;
            if (!cancelled) setAnswer(next);
            if (same && smallerBatch(batch)) { batch = smallerBatch(batch); continue; } // nothing finished inside the request: ask again with smaller calls
            if (same) { setAnswer(stopPending(next, !!picks)); break; } // a call that sorted nothing: settle the rest, never a partial answer with no Stop
          }
        } catch (err) { /* the part already classified stays; the rest stays kept and labelled */ }
        if (!cancelled) setResting(0);
      })
      .catch((err) => { if (!cancelled) setError(err.message || 'The catalogs could not be classified.'); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings?.token, settings?.databricksHost, warehouseId, scopeKey, attempt]);

  const stopNow = () => { stop.current.stopped = true; setAnswer(stopPending(stop.current.cur, !!picks)); setResting(0); };
  const evaluated = useMemo(() => (result ? evaluateTree(result, overrides) : null), [result, overrides]);

  // The draft is written in the same event as the click (never one render later), and once when the classification arrives.
  useEffect(() => {
    if (result && !fromDraft.current) setDraft({ tree: exportExclusions(result, overrides), treeResult: result, treeOverrides: overrides, treeScope });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);
  useEffect(() => { onReady?.(Boolean(result) && !resting && classifyReady(evaluated.totals)); }, [onReady, result, resting, evaluated]);

  const [sel, setSel] = useState({});
  const nodes = evaluated?.nodes || [];
  // One entry per visible item: { n, level } under its catalog group. Included: in catalogs, their in schemas open, tables on expand.
  // Excluded: the topmost excluded nodes (the exportExclusions set); an excluded catalog or schema opens to its children.
  const kids = (n, keep) => (open[n.fqn] ? n.children.filter(keep).flatMap((c) => [c, ...kids(c, keep)]) : []);
  const inGroups = nodes.filter((c) => c.in).map((c) => ({ c, head: c, items: c.children.filter((s) => s.in).flatMap((s) => [s, ...kids(s, (t) => t.in)]) }));
  const outGroups = nodes.map((c) => {
    if (!c.in) return { c, head: c, items: kids(c, () => true) };
    const tops = c.children.flatMap((s) => (!s.in ? [s, ...kids(s, () => true)] : s.children.filter((t) => !t.in)));
    return { c, head: null, items: tops };
  }).filter((g) => g.head || g.items.length);
  const visible = (groups) => groups.flatMap((g) => [...(g.head ? [g.head] : []), ...g.items]).map((n) => n.fqn);
  const picked = (groups) => visible(groups).filter((f) => sel[f]);
  const mark = (fqns, on) => setSel((prev) => { const next = { ...prev }; fqns.forEach((f) => { if (on) next[f] = true; else delete next[f]; }); return next; });
  const move = (groups, inn) => {
    const chosen = picked(groups);
    const top = chosen.filter((f) => !chosen.some((o) => o !== f && below(o, f)));
    const next = top.reduce((acc, f) => setNode(result, acc, f, inn), overrides);
    setOverrides(next);
    setSel({});
    setDraft({ tree: exportExclusions(result, next), treeOverrides: next });
  };
  const plainOut = evaluated?.totals.overrides ? 'you moved everything back to Included.' : 'every catalog, schema and table looked like business data.';

  const row = (n, side) => (
    <li key={n.fqn} data-tree-item={n.fqn} data-level={n.level} className={`flex flex-wrap items-center gap-2 rounded border border-border px-2 py-1 text-sm ${INDENT[n.level] || ''}`}>
      {n.children.length > 0 && (side === 'out' || n.level === 'schema')
        ? <button data-variant="secondary" type="button" data-tree-expand={n.fqn} aria-expanded={Boolean(open[n.fqn])} aria-label={`${open[n.fqn] ? 'Collapse' : 'Expand'} ${n.fqn}`} className="w-5 text-text-secondary"
          onClick={() => setOpen((prev) => ({ ...prev, [n.fqn]: !prev[n.fqn] }))}>{open[n.fqn] ? '▾' : '▸'}</button>
        : <span className="w-5" />}
      <input type="checkbox" aria-label={`Select ${n.fqn}`} checked={Boolean(sel[n.fqn])} onChange={(e) => mark([n.fqn], e.target.checked)} />
      <UcIcon kind={n.level} className="text-db-red-fg" />
      <span className="min-w-0 max-w-full truncate font-medium text-text-primary" title={n.fqn}>{n.name}</span>
      {(side === 'in' || n.unreadable) && n.level !== 'table' && <span data-tree-state className="text-text-secondary">{n.partial || plural(n.tables)}</span>}
      <span data-tree-reason className="text-text-secondary">{n.reason}</span>
    </li>
  );
  const listOf = (side, groups, total, empty) => {
    const chosen = picked(groups);
    const all = visible(groups);
    const btn = 'rounded border border-border px-2 py-1 text-sm disabled:opacity-50';
    return (
      <div data-tree-list={side} className="min-w-0 space-y-2">
        <h3 className="text-sm font-semibold text-text-primary">{side === 'in' ? 'Included' : 'Excluded'} ({plural(total)})</h3>
        <div className="flex flex-wrap gap-2">
          <button data-variant="secondary" type="button" className={btn} onClick={() => mark(all, true)}>Select all</button>
          <button data-variant="secondary" type="button" className={btn} onClick={() => mark(all, false)}>Deselect all</button>
          <button data-variant="secondary" type="button" className={btn} disabled={!chosen.length} onClick={() => move(groups, side === 'out')}>{side === 'in' ? 'Exclude selected' : 'Include selected'}</button>
        </div>
        {!groups.length && empty}
        {groups.map((g) => (
          <ul key={g.c.fqn} data-tree-group={g.c.fqn} className="space-y-1">
            {g.head ? row(g.head, side) : (
              <li className="flex items-center gap-2 ps-7 text-sm font-medium text-text-primary"><UcIcon kind="catalog" className="text-db-red-fg" /><span className="min-w-0 truncate" title={g.c.name}>{g.c.name}</span></li>
            )}
            {g.items.map((n) => row(n, side))}
          </ul>
        ))}
      </div>
    );
  };

  return (
    <section data-wiz-step="tree" className="space-y-4">
      <p className="text-sm text-text-secondary">go/inspire sorted your catalogs, schemas and tables from their names and comments. Tick items and move them between Included and Excluded. A node it was unsure about is kept, or left out when your scope has more than 100 tables.</p>
      {!result && !error && <BusyNote bar done={count.done} total={count.total} text="Classifying your catalogs" className="text-sm text-text-secondary" />}
      {error && (
        <div role="alert" className="text-sm text-error-fg">
          <PlainMessage as="span" text={error} />{' '}
          <button data-variant="secondary" type="button" className="min-h-6 underline" onClick={() => { setAnswer(null); setAttempt((n) => n + 1); }}>Try again</button>
        </div>
      )}
      {result && resting > 0 && (
        <p data-tree-resting role="status" className="flex flex-wrap items-center gap-3 text-sm text-text-secondary">
          <span>Sorting {resting} {resting === 1 ? 'item' : 'items'} left · {minutes ? `about ${minutesText(minutes)} at the current pace` : 'estimating…'}</span>
          <button data-variant="secondary" type="button" className="rounded border border-border px-2 py-1 text-sm" onClick={stopNow}>Stop and let me choose</button>
          <button data-variant="secondary" type="button" data-tree-accept className="rounded border border-border px-2 py-1 text-sm" onClick={stopNow}>Accept now</button>
        </p>
      )}
      {result && result.partial && !resting && <p data-tree-partial className="text-sm text-text-secondary">{result.partial_note || 'Some nodes are not classified yet and are kept.'}</p>}
      {evaluated && (
        <>
          <p data-tree-totals aria-live="polite" className="text-sm font-medium text-text-primary">{totalsLine(evaluated.totals)}</p>
          {!classifyReady(evaluated.totals) && <p data-tree-min role="status" className="text-sm text-warning-fg">Switch at least two tables in to go on.</p>}
          {evaluated.warnings.map((w) => <p key={w.fqn} data-tree-warning role="status" className="text-sm text-warning-fg">{w.text}</p>)}
          {unreadableCatalogs(nodes).length > 0 && <RequestAccessBar objects={unreadableCatalogs(nodes)} onSent={() => {}} />}
          {nodes.length === 0 && <p className="text-sm text-text-secondary">No catalogs found. Check that the App can read your catalogs.</p>}
          <div data-tree-lists className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {listOf('in', inGroups, evaluated.totals.in, <p className="text-sm text-text-secondary">Nothing is included yet. Select items in Excluded to include them.</p>)}
            {listOf('out', outGroups, evaluated.totals.out, <p data-tree-out-empty className="text-sm text-text-secondary">Nothing is left out because {plainOut} Select items in Included to leave them out.</p>)}
          </div>
        </>
      )}
    </section>
  );
}
