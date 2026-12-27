// REQ-587 W7: "Runs Inspire proposes". Plans the runs from draft.domains / draft.hubs (and draft.useCases for Match) with lib/runPlanner,
// lets the user drag to reorder, tick or untick, and merge a small domain. Writes draft.runPlan = { key, plannedAt, runType, runs: [{ ...run, plan, selected }], ... }
// where each plan is a G2 plan object (plan_version 1). Props (lib/startWizard.js): draft, setDraft, onReady. The launch is not here (W8 / launcher).
import { RUN_ORDER_NOTE } from '../../lib/runOrderNote';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { RECOMMENDED_RUNS, foldRuns, mergeDomains, moveTable, planRuns, reorderRuns, selectRecommended, toPlanObjects, toggleRun } from '../../lib/runPlanner';
import { estimateRunSeconds, formatEstimate, sumSeconds } from '../../lib/runTimeEstimate';
import BusyNote from '../BusyNote';
import Button from '../ui/Button';
import RunTables from './RunTables';
import { leftOutText, splitReadable, withoutTables } from '../../lib/readableTables';
import { askRunCheck } from '../../lib/runCheckAsk';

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

const withPlans = (whole, key, sessionId, plannedAt) => {
  const state = { ...whole, runs: whole.runs.map((r) => (r.coreTables.length ? r : { ...r, selected: false })) }; // RC7W-W1b-08: a run with 0 tables never starts
  const plans = toPlanObjects(state, { sessionId, runType: state.runType, plannedAt });
  return { ...state, key, plannedAt, runs: state.runs.map((r, i) => ({ ...r, plan: plans[i] })) };
};

// RC7W-W1a-09: the run check the launch makes, asked once for the whole list; its refusal names every table the person cannot read.
const readCheck = (apiFetch, warehouseId, launchParams) => (names) => askRunCheck(apiFetch,
  JSON.stringify({ params: { ...launchParams(), '01_uc_metadata': names.join(',') }, warehouse_id: warehouseId }))
  .then((c) => (Array.isArray(c?.pending) && c.pending.length ? { ok: false, unreadable: [], error: `still checking ${c.pending.join(', ')}` } : { ok: true }), (err) => ({ ok: false, unreadable: err?.body?.unreadable_all || err?.body?.unreadable || [], error: err?.message }));

const RunTick = memo(({ id, checked, label, disabled, toggleRef }) => <input type="checkbox" checked={checked} aria-label={label} disabled={disabled} onChange={() => toggleRef.current(id)} className="mt-0.5 size-6 shrink-0" />, (a, b) => a.checked === b.checked && a.label === b.label && a.disabled === b.disabled && a.id === b.id);

export default function RunsPlanStep({ draft, setDraft, onReady, apiFetch, settings, launchParams }) {
  const raw = useMemo(() => inputOf(draft), [draft?.domains, draft?.hubs, draft?.links, draft?.tables, draft?.path, draft?.useCases]); // eslint-disable-line react-hooks/exhaustive-deps
  const names = useMemo(() => [...new Set([...raw.tables, ...raw.hubs, ...raw.domains.flatMap((d) => [...(d.tables || []), ...(d.subdomains || []).flatMap((s) => s.tables || [])])])], [raw]);
  const askKey = JSON.stringify(names);
  const canAsk = Boolean(apiFetch && launchParams && names.length);
  const [read, setRead] = useState(null); // { key, left, error }: the tables the person cannot read, for this table list
  const [again, setAgain] = useState(0);
  useEffect(() => {
    if (!canAsk) return undefined;
    let live = true;
    splitReadable(names, readCheck(apiFetch, settings?.warehouseId, launchParams)).then((r) => { if (live) setRead({ key: askKey, left: r.left, error: r.error }); });
    return () => { live = false; };
  }, [askKey, canAsk, again]); // eslint-disable-line react-hooks/exhaustive-deps
  const checking = canAsk && read?.key !== askKey;
  const unreadable = read?.key === askKey ? read.left : [];
  const error = read?.key === askKey ? read.error || '' : '';
  const input = useMemo(() => withoutTables(raw, unreadable), [raw, read]); // eslint-disable-line react-hooks/exhaustive-deps
  const key = useMemo(() => JSON.stringify(input), [input]);
  const sessionId = String(draft?.sessionId || PENDING_SESSION);
  const [dragFrom, setDragFrom] = useState(-1);
  const [showLeft, setShowLeft] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [focusId, setFocusId] = useState(''); // the run whose handle keeps focus after a keyboard move
  const stored = draft?.runPlan && draft.runPlan.key === key ? draft.runPlan : null;
  const fresh = useMemo(() => (stored ? null : withPlans(planRuns(input), key, sessionId, new Date().toISOString())), [stored, input, key, sessionId]);
  const state = stored || fresh;

  useEffect(() => { if (fresh || (stored.held || '') !== error) setDraft({ runPlan: { ...state, held: error } }); }, [fresh, error]); // eslint-disable-line react-hooks/exhaustive-deps
  const selected = state.runs.filter((r) => r.selected).length;
  const blocked = error || (!state.runs.length ? 'No tables were placed in a run: go back to Data and narrow the scope.' : state.runs.every((r) => !r.coreTables.length) ? 'You cannot read any table in this scope. Ask for SELECT or pick other tables.' : !selected ? 'Select at least one run to start.' : '');
  useEffect(() => { onReady?.(!checking && !error && selected > 0); }, [selected, onReady, checking, error]);

  const change = (next) => setDraft({ runPlan: withPlans(next, key, sessionId, state.plannedAt) });
  const toggleRef = useRef(null);
  toggleRef.current = (id) => change(toggleRun(state, id));
  const drop = (to) => { if (dragFrom >= 0) change(reorderRuns(state, dragFrom, to)); setDragFrom(-1); };
  const isMatch = state.runType === 'Match';
  const comments = useMemo(() => new Map((Array.isArray(draft?.tables) ? draft.tables : []).map((t) => [t.name, t.comment || ''])), [draft?.tables]);
  const colsOf = useMemo(() => new Map((Array.isArray(draft?.tables) ? draft.tables : []).map((t) => [t.name, Array.isArray(t.columns) ? t.columns.length : Number(t.columns) || 0])), [draft?.tables]);
  const secsOf = (r) => estimateRunSeconds(r.coreTables.length + r.contextTables.length, [...r.coreTables, ...r.contextTables].reduce((n, t) => n + (colsOf.get(t) || 0), 0));
  const totalSecs = sumSeconds(state.runs.slice(0, RECOMMENDED_RUNS).map(secsOf));
  const firstRun = new Map(); state.runs.forEach((r) => { if (!firstRun.has(r.domain)) firstRun.set(r.domain, r.id); });
  const offerOf = (r) => (firstRun.get(r.domain) === r.id ? state.mergeOffers.find((o) => o.domain === r.domain) : undefined);
  const rowsOf = (names) => names.map((name) => ({ name, comment: comments.get(name) || '' }));
  useEffect(() => { if (focusId) { document.querySelector(`[data-run-row="${CSS.escape(focusId)}"] [data-run-handle]`)?.focus(); setFocusId(''); } }, [focusId]);
  const move = (i, to, id) => { if (to >= 0 && to < state.runs.length) { change(reorderRuns(state, i, to)); setFocusId(id); } };
  const onRowKey = (e, i, id) => {
    if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); move(i, i + (e.key === 'ArrowUp' ? -1 : 1), id); }
  };

  if (draft?.path === 'match' && (draft.useCases || []).some((u) => !Array.isArray(u.tables))) return <BusyNote text="Loading this step" className="text-sm text-text-secondary" />; // Match: wait for assignUseCases

  return (
    <section data-wiz-step="runsPlan" className="space-y-4">
      {checking && <BusyNote text="Checking which tables you can read" className="text-sm text-text-secondary" />}
      <h4 className="text-base font-semibold text-text-primary">Runs to start</h4>
      <p className="text-sm text-text-secondary">One run per domain; a large domain splits into subdomain runs. Runs are ranked by business fit and all are selected; use Deselect all or Select recommended (the top 3) to narrow them. Drag or use the arrows to reorder (Alt+Up / Alt+Down on a focused row), then tick any others you want now; unselected runs go to the Runs page as Deferred. {RUN_ORDER_NOTE}</p>
      <div className="flex gap-2">
        {[['Select all', (s) => ({ ...s, runs: s.runs.map((r) => ({ ...r, selected: true })) })], ['Deselect all', (s) => ({ ...s, runs: s.runs.map((r) => ({ ...r, selected: false })) })], ['Select recommended', selectRecommended]].map(([label, fn]) => <button data-variant="secondary" key={label} type="button" onClick={() => change(fn(state))} className="rounded-lg border border-border px-2 py-1 text-xs">{label}</button>)}
      </div>
      <ol className="space-y-2">
        {foldRuns(state.runs, expanded).shown.map((r, i) => (
          <li key={r.id} data-run-row={r.id} draggable onDragStart={() => setDragFrom(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => drop(i)} onDragEnd={() => setDragFrom(-1)} onKeyDown={(e) => onRowKey(e, i, r.id)}
            className="flex flex-wrap items-start gap-3 rounded-xl border border-border bg-surface p-3">
            <button data-variant="secondary" type="button" data-run-handle aria-label={`Reorder run ${i + 1}`} aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown" title="Drag, or Alt+Up / Alt+Down" className="inline-flex size-7 shrink-0 cursor-grab select-none items-center justify-center rounded text-text-secondary">⋮⋮</button>
            <RunTick id={r.id} checked={r.selected} label={`Run ${r.domain}${r.subdomains.length ? ` ${r.subdomains.join(' ')}` : ''}`} disabled={!r.coreTables.length} toggleRef={toggleRef} />
            <div data-run-info className="min-w-0 flex-1 text-sm text-text-primary">
              <p><b>{i + 1}. {[r.domain, ...r.subdomains].join(' / ')}</b> · {plural(r.coreTables.length, 'core table')}{r.contextTables.length ? ` + ${r.contextTables.length} shared hubs` : ''}{!isMatch && i < RECOMMENDED_RUNS && state.runs.length > RECOMMENDED_RUNS && <span data-run-recommended className="ms-2 rounded-full border border-border px-2 py-0.5 text-xs">Top domain: start here</span>}{formatEstimate(secsOf(r)) && <span data-run-estimate className="ms-2 text-text-secondary">{formatEstimate(secsOf(r))}</span>}</p>
              {!r.coreTables.length && <p className="text-error-fg">{unreadable.length ? 'You cannot read any table of this run, so it cannot start.' : 'This run has no tables, so it cannot start.'}</p>}
              {isMatch ? (
                <p className="text-text-secondary">Use cases: {r.useCases[0].text}{r.useCases.length > 1 ? ` (+${r.useCases.length - 1})` : ''}</p>
              ) : r.signalText ? <p className="text-text-secondary">Signal: {r.signalText}</p> : null}
              {offerOf(r) && (
                <p data-merge-offer={offerOf(r).domain} className="text-text-secondary">{offerOf(r).domain} has only {plural(offerOf(r).tableCount, 'table')}.{' '}
                  <button data-variant="secondary" type="button" className="inline-flex min-h-6 items-center text-db-red-fg underline underline-offset-2" onClick={() => setDraft({ domains: mergeDomains(input, offerOf(r).domain, offerOf(r).into).domains })}>Merge into {offerOf(r).into}</button>
                </p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1 text-xs">
              {[['up', -1, ChevronUp], ['down', 1, ChevronDown]].map(([dir, d, Icon]) => (
                <button data-variant="secondary" key={dir} type="button" aria-label={`Move run ${i + 1} ${dir}`} disabled={i + d < 0 || i + d >= state.runs.length} onClick={() => move(i, i + d, r.id)} className="inline-flex size-7 items-center justify-center rounded border border-border disabled:opacity-40"><Icon size={14} aria-hidden /></button>
              ))}
              {isMatch ? <span className="rounded-full border border-border px-2 py-0.5">Match Run</span> : (
                <span data-run-mode={r.selected ? 'now' : 'deferred'} className={`font-semibold ${r.selected ? 'text-db-red-fg' : 'text-text-secondary'}`}>{r.selected ? 'Runs now' : 'Waits'}</span>
              )}
            </div>
            <details className="min-w-0 basis-full text-sm">
              <summary className="cursor-pointer text-text-secondary">Show tables</summary>
              <div className="mt-2">
                <RunTables rows={rowsOf(r.coreTables)} label={`Search tables in ${runName(r)}`} rowAttr="data-run-table-row" actions={(t) => (
                  <>
                    {state.runs.filter((o) => o.id !== r.id).map((o) => <button data-variant="secondary" key={o.id} type="button" data-run-chip aria-label={`Move ${t.name} to run ${runName(o)}`} onClick={() => change(moveTable(state, t.name, o.id))} className="rounded-lg border border-border px-2 py-1 text-xs">→ {runName(o)}</button>)}
                    <button data-variant="secondary" type="button" aria-label={`Exclude ${t.name}`} onClick={() => change(moveTable(state, t.name, ''))} className="rounded-lg border border-border px-2 py-1 text-xs">Exclude</button>
                  </>
                )} />
              </div>
            </details>
          </li>
        ))}
      </ol>
      {foldRuns(state.runs, expanded).hidden > 0 && <button data-variant="secondary" type="button" data-runs-expand onClick={() => setExpanded(true)} className="rounded-lg border border-border px-2 py-1 text-xs">{plural(foldRuns(state.runs, expanded).hidden, 'more run')} (expand)</button>}
      {unreadable.length > 0 && (
        <details data-unreadable-left-out="" className="rounded-xl border border-border bg-surface p-3 text-sm">
          <summary className="cursor-pointer font-semibold text-text-primary">{leftOutText(unreadable.length)}</summary>
          <ul className="mt-2 list-disc ps-5 text-text-secondary">{unreadable.map((t) => <li key={t}>{t}</li>)}</ul>
        </details>
      )}
      {formatEstimate(totalSecs) && <p data-runs-total-estimate className="text-sm text-text-secondary">The first {plural(Math.min(RECOMMENDED_RUNS, state.runs.length), 'run')} take {formatEstimate(totalSecs)} in total.</p>}
      {state.leftOut?.length > 0 && (
        <div data-left-out="" className="space-y-2 rounded-xl border border-border bg-surface p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-text-primary">Left out: {plural(state.leftOut.length, 'table')}</p>
            <button data-variant="secondary" type="button" aria-expanded={showLeft} onClick={() => setShowLeft((v) => !v)} className="rounded-lg border border-border px-2 py-1 text-xs">{showLeft ? 'Hide' : 'View'}</button>
          </div>
          {showLeft && <RunTables rows={rowsOf(state.leftOut)} label="Search tables left out" rowAttr="data-left-out-row" actions={(t) => (
            state.runs.map((o) => <button data-variant="secondary" key={o.id} type="button" data-run-chip aria-label={`Include ${t.name} in run ${runName(o)}`} onClick={() => change(moveTable(state, t.name, o.id))} className="rounded-lg border border-border px-2 py-1 text-xs">→ {runName(o)}</button>)
          )} />}
        </div>
      )}
      {isMatch && state.unmapped.length ? (
        <div data-no-support className="rounded-xl border border-border bg-surface p-3 text-sm text-text-primary">
          <p className="font-medium">No supporting data: {plural(state.unmapped.length, 'use case')}</p>
          <ul className="mt-1 list-disc ps-5 text-text-secondary">{state.unmapped.map((u) => <li key={u.ref}>{u.text}</li>)}</ul>
        </div>
      ) : null}
      <p data-runs-sequential className="text-xs text-text-secondary">The runs go one after another, and you can change your mind at any point: remove one, move it up, or push it later.</p>
      {blocked && <p data-runs-blocked role="alert" className="text-sm font-medium text-error-fg">{blocked}</p>}
      {error && <Button variant="secondary" data-runs-check-again="" onClick={() => { setRead(null); setAgain((n) => n + 1); }}>Check again</Button>}
    </section>
  );
}
