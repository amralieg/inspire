// REQ-587 W7: "Runs Inspire proposes". Plans the runs from draft.domains / draft.hubs (and draft.useCases for Match) with lib/runPlanner,
// lets the user drag to reorder, tick or untick, and merge a small domain. Writes draft.runPlan = { key, plannedAt, runType, runs: [{ ...run, plan, selected }], ... }
// where each plan is a G2 plan object (plan_version 1). Props (lib/startWizard.js): draft, setDraft, onReady. The launch is not here (W8 / launcher).
import { useEffect, useMemo, useState } from 'react';
import { footerText, mergeDomains, planRuns, reorderRuns, toPlanObjects, toggleRun } from '../../lib/runPlanner';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const PENDING_SESSION = 'pending'; // the session id is stamped by the launcher; the plan is complete without it

const inputOf = (draft) => ({
  domains: Array.isArray(draft?.domains) ? draft.domains : [],
  hubs: Array.isArray(draft?.hubs) ? draft.hubs : [],
  links: Array.isArray(draft?.links) ? draft.links : [],
  runType: draft?.path === 'match' ? 'Match' : 'Discover',
  userUseCases: draft?.path === 'match' ? (draft.useCases || []).map((u) => ({ ref: u.ref ?? (u.input_no != null ? String(u.input_no) : undefined), text: u.text ?? u.name, tables: u.tables, domain: u.domain })) : [],
});

const withPlans = (state, key, sessionId, plannedAt) => {
  const plans = toPlanObjects(state, { sessionId, runType: state.runType, plannedAt });
  return { ...state, key, plannedAt, runs: state.runs.map((r, i) => ({ ...r, plan: plans[i] })) };
};

export default function RunsPlanStep({ draft, setDraft, onReady }) {
  const input = useMemo(() => inputOf(draft), [draft?.domains, draft?.hubs, draft?.links, draft?.path, draft?.useCases]); // eslint-disable-line react-hooks/exhaustive-deps
  const key = useMemo(() => JSON.stringify(input), [input]);
  const sessionId = String(draft?.sessionId || PENDING_SESSION);
  const [dragFrom, setDragFrom] = useState(-1);
  const stored = draft?.runPlan && draft.runPlan.key === key ? draft.runPlan : null;
  const fresh = useMemo(() => (stored ? null : withPlans(planRuns(input), key, sessionId, new Date().toISOString())), [stored, input, key, sessionId]);
  const state = stored || fresh;

  useEffect(() => { if (fresh) setDraft({ runPlan: fresh }); }, [fresh]); // eslint-disable-line react-hooks/exhaustive-deps
  const selected = state.runs.filter((r) => r.selected).length;
  useEffect(() => { onReady?.(selected > 0); }, [selected, onReady]);

  const change = (next) => setDraft({ runPlan: withPlans(next, key, sessionId, state.plannedAt) });
  const drop = (to) => { if (dragFrom >= 0) change(reorderRuns(state, dragFrom, to)); setDragFrom(-1); };
  const isMatch = state.runType === 'Match';

  return (
    <section data-wiz-step="runsPlan" className="space-y-4">
      <p className="text-sm text-text-secondary">One run per domain; a large domain splits into subdomain runs. Drag to reorder, then tick the runs to start now. The rest wait on the Runs page.</p>
      <ol className="space-y-2">
        {state.runs.map((r, i) => (
          <li key={r.id} data-run-row={r.id} draggable onDragStart={() => setDragFrom(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => drop(i)} onDragEnd={() => setDragFrom(-1)}
            className="flex items-start gap-3 rounded-xl border border-border bg-surface p-3">
            <span data-run-handle aria-hidden="true" className="cursor-grab select-none text-text-secondary">⋮⋮</span>
            <input type="checkbox" checked={r.selected} aria-label={`Run ${r.domain}${r.subdomains.length ? ` ${r.subdomains.join(' ')}` : ''}`} onChange={() => change(toggleRun(state, r.id))} className="mt-1" />
            <div className="min-w-0 flex-1 text-sm text-text-primary">
              <p><b>{i + 1}. {[r.domain, ...r.subdomains].join(' / ')}</b> · {plural(r.coreTables.length, 'core table')}{r.contextTables.length ? ` + ${r.contextTables.length} shared hubs` : ''}</p>
              {isMatch ? (
                <p className="text-text-secondary">Use cases: {r.useCases[0].text}{r.useCases.length > 1 ? ` (+${r.useCases.length - 1})` : ''}</p>
              ) : r.signalText ? <p className="text-text-secondary">Signal: {r.signalText}</p> : null}
            </div>
            <div className="flex shrink-0 items-center gap-1 text-xs">
              <button type="button" aria-label={`Move run ${i + 1} up`} disabled={i === 0} onClick={() => change(reorderRuns(state, i, i - 1))}>Up</button>
              <button type="button" aria-label={`Move run ${i + 1} down`} disabled={i === state.runs.length - 1} onClick={() => change(reorderRuns(state, i, i + 1))}>Down</button>
              <span className="rounded-full border border-border px-2 py-0.5">{isMatch ? 'Match Run' : r.selected ? 'Selected' : 'Deferred'}</span>
            </div>
          </li>
        ))}
      </ol>
      {state.mergeOffers.map((o) => (
        <div key={o.domain} data-merge-offer={o.domain} className="flex items-center justify-between rounded-xl border border-border bg-surface p-3 text-sm text-text-primary">
          <span>{o.domain} has only {plural(o.tableCount, 'table')}. Merge it into {o.into}?</span>
          <button type="button" className="text-db-red-fg underline underline-offset-2" onClick={() => setDraft({ domains: mergeDomains(input, o.domain, o.into).domains })}>Merge into {o.into}</button>
        </div>
      ))}
      {isMatch && state.unmapped.length ? (
        <div data-no-support className="rounded-xl border border-border bg-surface p-3 text-sm text-text-primary">
          <p className="font-medium">No supporting data: {plural(state.unmapped.length, 'use case')}</p>
          <ul className="mt-1 list-disc ps-5 text-text-secondary">{state.unmapped.map((u) => <li key={u.ref}>{u.text}</li>)}</ul>
        </div>
      ) : null}
      <p data-runs-footer className="text-sm font-medium text-text-primary">{footerText(state, state.runType)}</p>
    </section>
  );
}
