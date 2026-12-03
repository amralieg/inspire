// REQ-584 (U9): the suggested joins across the tables the wizard will read, pre-filled, each removable, with "Add a join" (the Relationships
// section's pickers). Names only: the backend suggests by declared key and column name. The person's decisions live in draft.joins as
// [{ from, to, source, removed? }]: a suggestion the person removes stays in the list with removed: true, so the launch can say so.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Undo2, X } from 'lucide-react';
import RelationshipsSection from '../RelationshipsSection';
import { linkLabel, sameLink, MAX_LINK_ROWS } from '../../lib/tableRelationships';
import { makeApiPostText } from '../../lib/apiClient';
import { PlainMessage } from '../TechnicalDetails';
import BusyNote, { useServerCount } from '../BusyNote';
import { newSessionId } from '../../lib/runState';

const BUTTON = 'inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-text-primary hover:bg-bg-subtle disabled:opacity-50';
const short = (table) => String(table).split('.').pop();
export const joinText = (j) => `${short(j.from.table)}.${j.from.column} → ${short(j.to.table)}.${j.to.column}`;
// REQ-587 W5 (links): a link is named by its two 4-part columns (catalog.schema.table.column); "Found by" says how it was found.
export const linkPart = (side) => `${side.table}.${side.column}`;
export const foundBy = (source) => (source === 'declared key' ? 'declared FK' : source === 'user' || source === 'person' ? 'added by you' : 'name match');
const isDeclared = (j) => j.source === 'declared key';
const keyOf = (tables) => tables.map((t) => t.toLowerCase()).sort().join('|');

// The joins the person keeps, and the ones they took out, for tables still in scope.
export function joinsInScope(joins, tables) {
  const have = new Set(tables.map((t) => t.toLowerCase()));
  return (Array.isArray(joins) ? joins : []).filter((j) => have.has(j.from.table.toLowerCase()) && have.has(j.to.table.toLowerCase()));
}
export const keptJoins = (joins, tables) => joinsInScope(joins, tables).filter((j) => !j.removed);

// Adds the suggestions the list does not hold yet (either direction). Anything the person did stays as it is.
// removedLinks ([{ from, to }], 4-part names): a suggestion the person removed earlier comes back already removed, never as a new link.
export const mergeSuggestions = (joins, suggestions, removedLinks = []) => {
  const next = [...(joins || [])];
  const wasRemoved = (s) => removedLinks.some((r) => (r.from === linkPart(s.from) && r.to === linkPart(s.to)) || (r.from === linkPart(s.to) && r.to === linkPart(s.from)));
  for (const s of suggestions) {
    if (!next.some((j) => sameLink(j, s))) next.push({ from: s.from, to: s.to, source: s.source, ...(wasRemoved(s) ? { removed: true } : {}) });
  }
  return next;
};

// tables: every table the person has picked. groups: lists of tables that are read together (one run); a suggestion across two groups is not shown.
// linksMode (the W5 Links step): each link is a row with From, To and Found by, declared keys first; a link the person adds has source user.
export default function WizardJoins({ tables, groups, joins, setJoins, settings, inspireDatabase, linksMode = false, removedLinks }) {
  // The wizard's apiFetch reads only; the joins route is a POST, sent as the plan routes are. RelationshipsSection gets the same call in its own shape.
  const warehouseId = settings?.warehouseId || '';
  const postText = useMemo(() => {
    return makeApiPostText({ token: settings?.token, databricksHost: settings?.databricksHost });
  }, [settings?.token, settings?.databricksHost]);
  const [state, setState] = useState({ status: 'idle', error: '' });
  const [adding, setAdding] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const tablesKey = keyOf(tables);
  // One id per read (StrictMode runs the effect twice with the same one), so the bar polls the id the request carries.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const progress_id = useMemo(() => newSessionId(), [tablesKey, warehouseId, inspireDatabase, attempt]);
  const count = useServerCount(settings, state.status === 'loading' ? progress_id : '');
  const together = useMemo(() => (a, b) => (groups || [tables]).some((g) => { const l = g.map((t) => t.toLowerCase()); return l.includes(a.toLowerCase()) && l.includes(b.toLowerCase()); }), [groups, tables]);

  // Leaving the step does not drop the answer: the review still waits for it.
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  useEffect(() => {
    if (tables.length < 2) { setState({ status: 'idle', error: '' }); setJoins({ joinsLoading: false }); return undefined; }
    let cancelled = false;
    setState({ status: 'loading', error: '' });
    setJoins({ joinsLoading: true });
    postText(`/api/relationships?warehouse_id=${encodeURIComponent(warehouseId || '')}`, {
      body: JSON.stringify({ tables, inspire_database: inspireDatabase || undefined, progress_id }),
    }).then((d) => {
      if (cancelled && alive.current) return;
      const found = (d.suggestions || []).filter((s) => together(s.from.table, s.to.table));
      setJoins((prev) => ({ joins: mergeSuggestions(prev.joins, found, removedLinks), joinsLoading: false }));
      if (!cancelled) setState({ status: 'done', error: '', unread: (d.unreadable || []).length });
    }).catch((e) => { if (!cancelled || !alive.current) setJoins({ joinsLoading: false }); if (!cancelled) setState({ status: 'error', error: e.message || 'The joins could not be read.' }); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tablesKey, warehouseId, inspireDatabase, attempt, postText]);

  if (tables.length < 2) return null;
  const inScope = joinsInScope(joins, tables);
  const kept = inScope.filter((j) => !j.removed);
  const shown = linksMode ? [...kept.filter(isDeclared), ...kept.filter((j) => !isDeclared(j))] : kept;
  const own = (source) => (linksMode && source === 'person' ? 'user' : source);
  const removed = inScope.filter((j) => j.removed);
  const put = (fn) => setJoins((prev) => ({ joins: fn(prev.joins || []) }));
  // RelationshipsSection hands back the list it wants kept: a link it no longer holds is removed (a person's own is dropped, a suggestion is flagged);
  // a link it adds that the person took out before is restored.
  const onRelationships = (list) => put((all) => {
    const out = [];
    for (const j of all) {
      const inList = list.some((l) => sameLink(l, j));
      if (!joinsInScope([j], tables).length) out.push(j);
      else if (j.removed) out.push(inList ? { from: j.from, to: j.to, source: j.source } : j);
      else if (inList) out.push(j);
      else if (j.source !== 'person' && j.source !== 'user') out.push({ ...j, removed: true });
    }
    for (const l of list) if (!out.some((j) => sameLink(j, l))) out.push({ from: l.from, to: l.to, source: own(l.source) });
    return out;
  });
  const restore = (j) => put((all) => all.map((x) => (x === j ? { from: j.from, to: j.to, source: j.source } : x)));

  const noun = linksMode ? 'link' : 'join';
  return (
    <section data-wiz-joins="" aria-label="How your tables join" className="space-y-3 rounded-lg border border-border p-4">
      {state.status === 'loading' && <BusyNote bar data-wiz-joins-loading="" text="Looking for joins between your tables" hint="This step takes about a minute." done={count.done} total={count.total} className="text-xs text-text-secondary" />}
      {state.status === 'error' && (
        <div role="alert" className="text-xs text-error-fg">
          <PlainMessage as="span" text={state.error} />{' '}
          <button type="button" className="font-semibold underline" onClick={() => setAttempt((n) => n + 1)}>Try again</button>
        </div>
      )}
      {linksMode && state.status === 'done' && <p data-wiz-links-summary="" className="text-sm font-medium text-text-primary">{kept.length ? `Found ${kept.length} link${kept.length === 1 ? '' : 's'}` : 'No links found'} in {tables.length} tables. Checked declared keys and matching column names.</p>}
      {state.status === 'done' && kept.length === 0 && <p data-wiz-joins-none="" className="text-xs text-text-secondary">{state.unread ? 'No joins are suggested because the App cannot read the columns of some of these tables.' : 'No joins suggested.'} Add one if your tables join.</p>}
      {removed.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-semibold text-text-secondary">Removed ({removed.length})</p>
          <ul aria-label="Removed joins" className="grid gap-1">
            {removed.map((j) => (
              <li key={joinText(j)} data-wiz-join-removed={joinText(j)} className="flex min-w-0 items-center gap-2 rounded-md border border-dashed border-border px-2 py-1 text-xs">
                <span className="min-w-0 truncate font-mono text-text-secondary line-through" title={joinText(j)}>{joinText(j)}</span>
                <button type="button" aria-label={`Restore ${noun} ${joinText(j)}`} onClick={() => restore(j)} className="ms-auto inline-flex min-h-6 items-center gap-1 font-semibold text-primary-fg hover:underline">
                  <Undo2 size={14} aria-hidden /> Restore
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <button type="button" data-wiz-join-add="" aria-expanded={adding} className={BUTTON} onClick={() => setAdding((v) => !v)}>
        {adding ? 'Done adding' : `Add a ${noun}`}
      </button>
      {(adding || kept.length > 0) && (
        <div data-wiz-joins-list="">
          {adding
            ? <RelationshipsSection tables={tables} relationships={kept} onRelationships={onRelationships} apiFetch={postText} warehouseId={warehouseId} />
            : linksMode ? (
              <>
              <table aria-label="Links kept" className="w-full table-fixed text-xs">
                <thead><tr className="text-start text-text-secondary"><th className="py-1 text-start">From</th><th className="py-1 text-start">To</th><th className="w-28 py-1 text-start">Found by</th><th className="w-8" /></tr></thead>
                <tbody>
                  {shown.slice(0, MAX_LINK_ROWS).map((j) => (
                    <tr key={`${linkPart(j.from)}>${linkPart(j.to)}`} data-wiz-link="" data-link-from={linkPart(j.from)} data-link-to={linkPart(j.to)} data-link-by={foundBy(j.source)} className="border-t border-border">
                      <td className="py-1.5 pe-2 truncate font-mono text-text-primary" title={linkPart(j.from)}>{linkLabel(j.from)}</td>
                      <td className="py-1.5 pe-2 truncate font-mono text-text-primary" title={linkPart(j.to)}>{linkLabel(j.to)}</td>
                      <td className="py-1.5 pe-2 text-text-secondary">{foundBy(j.source)}</td>
                      <td className="py-1.5 text-end"><button type="button" aria-label={`Remove link ${linkPart(j.from)} to ${linkPart(j.to)}`} onClick={() => onRelationships(kept.filter((x) => x !== j))} className="inline-flex min-h-6 min-w-6 items-center justify-center text-text-tertiary hover:text-db-red-fg"><X size={14} aria-hidden /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {shown.length > MAX_LINK_ROWS && <p data-wiz-links-capped="" className="text-xs text-text-secondary">Showing the first {MAX_LINK_ROWS} of {shown.length} links, declared keys first. The rest are kept; remove a link or add one above.</p>}
              </>
            ) : (
              <ul aria-label="Joins kept" className="grid gap-2">
                {kept.map((j) => (
                  <li key={joinText(j)} data-wiz-join={joinText(j)} className="flex min-w-0 flex-wrap items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs">
                    <span className="min-w-0 truncate font-mono text-text-primary" title={joinText(j)}>{joinText(j)}</span>
                    <span className="ms-auto text-text-secondary">{j.source === 'person' ? 'added by you' : j.source}</span>
                    <button type="button" aria-label={`Remove join ${joinText(j)}`} onClick={() => onRelationships(kept.filter((x) => x !== j))} className="text-text-tertiary hover:text-db-red-fg"><X size={14} aria-hidden /></button>
                  </li>
                ))}
              </ul>
            )}
        </div>
      )}
    </section>
  );
}
