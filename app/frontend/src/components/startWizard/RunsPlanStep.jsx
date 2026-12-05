// REQ-587 W7: "Runs Inspire proposes". Plans the runs from draft.domains / draft.hubs (and draft.useCases for Match) with lib/runPlanner,
// lets the user drag to reorder, tick or untick, and merge a small domain. Writes draft.runPlan = { key, plannedAt, runType, runs: [{ ...run, plan, selected }], ... }
// where each plan is a G2 plan object (plan_version 1). Props (lib/startWizard.js): draft, setDraft, onReady. The launch is not here (W8 / launcher).
import { useEffect, useMemo, useState } from 'react';
import { mergeDomains, moveTable, planRuns, reorderRuns, toPlanObjects, toggleRun } from '../../lib/runPlanner';
import BusyNote from '../BusyNote';
import RunTables from './RunTables';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const runName = (r) => [r.domain, ...r.subdomains].join(' / ');
const PENDING_SESSION = 'pending'; // the session id is stamped by the launcher; the plan is complete without it

const inputOf = (draft) => ({
  domains: Array.isArray(draft?.domains) ? draft.domains : [],
  hubs: Array.isArray(draft?.hubs) ? draft.hubs : [],
  links: Array.isArray(draft?.links) ? draft.links : [],
  tables: (Array.isArray(draft?.tables) ? draft.tables : []).map((t) => (typeof t === 'string' ? t : t.name)),
  runType: draft?.path === 'match' ? 'Match' : 'Discover',
  userUseCases: draft?.path === 'match' ? (draft.useCases || []).map((u) => ({ ref: u.ref ?? (u.input_no != null ? String(u.input_no) : undefined), text: u.text ?? u.name, tables: u.tables, domain: u.domain })) : [],
});

const withPlans = (state, key, sessionId, plannedAt) => {
  const plans = toPlanObjects(state, { sessionId, runType: state.runType, plannedAt });
  return { ...state, key, plannedAt, runs: state.runs.map((r, i) => ({ ...r, plan: plans[i] })) };
};

export default function RunsPlanStep({ draft, setDraft, onReady }) {
  const input = useMemo(() => inputOf(draft), [draft?.domains, draft?.hubs, draft?.links, draft?.tables, draft?.path, draft?.useCases]); // eslint-disable-line react-hooks/exhaustive-deps
  const key = useMemo(() => JSON.stringify(input), [input]);
  const sessionId = String(draft?.sessionId || PENDING_SESSION);
  const [dragFrom, setDragFrom] = useState(-1);
  const [focusId, setFocusId] = useState(''); // the run whose handle keeps focus after a keyboard move
  const stored = draft?.runPlan && draft.runPlan.key === key ? draft.runPlan : null;
  const fresh = useMemo(() => (stored ? null : withPlans(planRuns(input), key, sessionId, new Date().toISOString())), [stored, input, key, sessionId]);
  const state = stored || fresh;

  useEffect(() => { if (fresh) setDraft({ runPlan: fresh }); }, [fresh]); // eslint-disable-line react-hooks/exhaustive-deps
  const selected = state.runs.filter((r) => r.selected).length;
  const blocked = !state.runs.length ? 'No tables were placed in a run: go back to Data and narrow the scope.' : !selected ? 'No run is ticked: tick at least one run to start now.' : '';
  useEffect(() => { onReady?.(selected > 0); }, [selected, onReady]);

  const change = (next) => setDraft({ runPlan: withPlans(next, key, sessionId, state.plannedAt) });
  const drop = (to) => { if (dragFrom >= 0) change(reorderRuns(state, dragFrom, to)); setDragFrom(-1); };
  const isMatch = state.runType === 'Match';
  const comments = useMemo(() => new Map((Array.isArray(draft?.tables) ? draft.tables : []).map((t) => [t.name, t.comment || ''])), [draft?.tables]);
  const firstRun = new Map(); state.runs.forEach((r) => { if (!firstRun.has(r.domain)) firstRun.set(r.domain, r.id); });
  const offerOf = (r) => (firstRun.get(r.domain) === r.id ? state.mergeOffers.find((o) => o.domain === r.domain) : undefined);
  const rowsOf = (names) => names.map((name) => ({ name, comment: comments.get(name) || '' }));
  useEffect(() => { if (focusId) { document.querySelector(`[data-run-row="${CSS.escape(focusId)}"] [data-run-handle]`)?.focus(); setFocusId(''); } }, [focusId]);
  const onHandleKey = (e, i, id) => {
    const to = e.altKey && e.key === 'ArrowUp' ? i - 1 : e.altKey && e.key === 'ArrowDown' ? i + 1 : -1;
    if (to < 0 || to >= state.runs.length) return;
    e.preventDefault(); change(reorderRuns(state, i, to)); setFocusId(id);
  };

  if (draft?.path === 'match' && (draft.useCases || []).some((u) => !Array.isArray(u.tables))) return <BusyNote text="Loading this step" className="text-sm text-text-secondary" />; // Match: wait for assignUseCases

  return (
    <section data-wiz-step="runsPlan" className="space-y-4">
      <p className="text-sm text-text-secondary">One run per domain; a large domain splits into subdomain runs. Drag to reorder, then tick the runs to start now. The rest wait on the Runs page.</p>
      <ol className="space-y-2">
        {state.runs.map((r, i) => (
          <li key={r.id} data-run-row={r.id} draggable onDragStart={() => setDragFrom(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => drop(i)} onDragEnd={() => setDragFrom(-1)}
            className="flex flex-wrap items-start gap-3 rounded-xl border border-border bg-surface p-3">
            <button type="button" data-run-handle aria-label={`Reorder run ${i + 1}`} onKeyDown={(e) => onHandleKey(e, i, r.id)} className="inline-flex size-7 shrink-0 cursor-grab select-none items-center justify-center rounded text-text-secondary">⋮⋮</button>
            <input type="checkbox" checked={r.selected} aria-label={`Run ${r.domain}${r.subdomains.length ? ` ${r.subdomains.join(' ')}` : ''}`} onChange={() => change(toggleRun(state, r.id))} className="mt-1" />
            <div className="min-w-0 flex-1 text-sm text-text-primary">
              <p><b>{i + 1}. {[r.domain, ...r.subdomains].join(' / ')}</b> · {plural(r.coreTables.length, 'core table')}{r.contextTables.length ? ` + ${r.contextTables.length} shared hubs` : ''}</p>
              {isMatch ? (
                <p className="text-text-secondary">Use cases: {r.useCases[0].text}{r.useCases.length > 1 ? ` (+${r.useCases.length - 1})` : ''}</p>
              ) : r.signalText ? <p className="text-text-secondary">Signal: {r.signalText}</p> : null}
            </div>
            <div className="flex shrink-0 items-center gap-1 text-xs">
              {isMatch ? <span className="rounded-full border border-border px-2 py-0.5">Match Run</span> : (
                <span data-run-mode={r.selected ? 'now' : 'deferred'} className={`rounded-full border px-2.5 py-0.5 font-semibold ${r.selected ? 'border-db-red/40 bg-db-red-50 text-db-red-fg' : 'border-border bg-bg-subtle text-text-secondary'}`}>{r.selected ? 'Runs now' : 'Waits'}</span>
              )}
            </div>
            {offerOf(r) && (
              <div data-merge-offer={offerOf(r).domain} className="flex basis-full items-center justify-between rounded-lg border border-border bg-bg-subtle p-2 text-sm text-text-primary">
                <span>{offerOf(r).domain} has only {plural(offerOf(r).tableCount, 'table')}. Merge it into {offerOf(r).into}?</span>
                <button type="button" className="text-db-red-fg underline underline-offset-2" onClick={() => setDraft({ domains: mergeDomains(input, offerOf(r).domain, offerOf(r).into).domains })}>Merge into {offerOf(r).into}</button>
              </div>
            )}
            <details className="min-w-0 basis-full text-sm">
              <summary className="cursor-pointer text-text-secondary">Show tables</summary>
              <div className="mt-2">
                <RunTables rows={rowsOf(r.coreTables)} label={`Search tables in ${runName(r)}`} rowAttr="data-run-table-row" actions={(t) => (
                  <>
                    <select aria-label={`Move ${t.name} to run`} value="" onChange={(e) => e.target.value && change(moveTable(state, t.name, e.target.value))} className="w-40 max-w-full rounded-lg border border-border bg-surface px-2 py-1 text-xs">
                      <option value="">Move to run</option>
                      {state.runs.filter((o) => o.id !== r.id).map((o) => <option key={o.id} value={o.id}>{o.order}. {runName(o)}</option>)}
                    </select>
                    <button type="button" aria-label={`Exclude ${t.name}`} onClick={() => change(moveTable(state, t.name, ''))} className="rounded-lg border border-border px-2 py-1 text-xs">Exclude</button>
                  </>
                )} />
              </div>
            </details>
          </li>
        ))}
      </ol>
      {state.leftOut?.length > 0 && (
        <div data-left-out="" className="space-y-2 rounded-xl border border-border bg-surface p-3">
          <p className="text-sm font-semibold text-text-primary">Left out: {plural(state.leftOut.length, 'table')}</p>
          <RunTables rows={rowsOf(state.leftOut)} label="Search tables left out" rowAttr="data-left-out-row" actions={(t) => (
            <select aria-label={`Include ${t.name} in a run`} value="" onChange={(e) => e.target.value && change(moveTable(state, t.name, e.target.value))} className="w-40 max-w-full rounded-lg border border-border bg-surface px-2 py-1 text-xs">
              <option value="">Include in a run</option>
              {state.runs.map((o) => <option key={o.id} value={o.id}>{o.order}. {runName(o)}</option>)}
            </select>
          )} />
        </div>
      )}
      {isMatch && state.unmapped.length ? (
        <div data-no-support className="rounded-xl border border-border bg-surface p-3 text-sm text-text-primary">
          <p className="font-medium">No supporting data: {plural(state.unmapped.length, 'use case')}</p>
          <ul className="mt-1 list-disc ps-5 text-text-secondary">{state.unmapped.map((u) => <li key={u.ref}>{u.text}</li>)}</ul>
        </div>
      ) : null}
      {blocked && <p data-runs-blocked role="alert" className="text-sm font-medium text-error-fg">{blocked}</p>}
    </section>
  );
}
