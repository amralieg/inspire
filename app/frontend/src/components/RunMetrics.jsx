import { useState } from 'react';
import { Clock, CircleDollarSign } from 'lucide-react';
import StatBox from './StatBox';
import { ConsultantHours } from './ConsultantHours';
import { moneyText } from './ValueBox';
import { unifiedTotal, RunValueKinds, RUN_VALUE_LABEL } from './ValueTotalsPanel';
import { consultantSaved, consultantPrefs, consultantCounts } from '../lib/consultantSaved';
import Badge from './ui/Badge';
import { plural } from '../lib/plural';
import { statusLabel } from '../lib/valueLabels';

// REQ-630/631/633: the three metric boxes of a run (score blue, value red, saved green) in fixed columns, the overall band above the list,
// and the Recent | Value sort. The same StatBox everywhere; a missing figure shows a dash and its reason, never a missing box.
export const RUN_COLS = 'grid grid-cols-3 gap-3';
const WAITING = { running: 'running', quiet: 'running', deferred: 'deferred', cancelled: 'cancelled', failed: 'failed' };

// One amount for a run's value: its only total, or its totals converted to one currency; null when none or not convertible.
export const runAmount = (value) => {
  const totals = value?.totals || [];
  if (!totals.length) return null;
  return totals.length === 1 ? totals[0] : unifiedTotal(totals, value?.currency, value);
};
const money = (a) => (a ? moneyText(a.currency, a.amount) : null);

export function RunBoxes({ status, score, value, valueKnown, uses, mvps, docs = 0 }) {
  const [hours, setHours] = useState(false);
  const waiting = WAITING[status];
  const amount = waiting ? null : runAmount(value);
  const consultantN = consultantCounts({ useCases: uses, mvpsLive: mvps, docs });
  const got = consultantSaved(consultantN, consultantPrefs().overrides); // REQ-AUD-12: documents count here as on the Results header
  const none = (why) => ({ value: null, context: why });
  const calculated = Number(value?.n_calculated) > 0 && !(Number(value?.n_estimated) > 0);
  const phrase = statusLabel(calculated).toLowerCase();
  const counts = [Number(value?.n_calculated) > 0 && `${value.n_calculated} calculated`, Number(value?.n_estimated) > 0 && `${value.n_estimated} ${Number(value.n_estimated) === 1 ? 'estimate' : 'estimates'}`].filter(Boolean).join(' + ') || '0 estimates';
  const scoreBox = waiting ? none(waiting) : score == null ? none('not scored') : { value: score.toFixed(1), context: 'average go/inspire score' };
  // REQ-096: a card with no computed value (in progress, still reading, or nothing yet) says "Not calculated"; the run state stays in its own badge on the card.
  // REQ-633: a deferred, cancelled or failed run also names that state beside the badge; running and loading stay out of the value box.
  const endedState = ['deferred', 'cancelled', 'failed'].includes(waiting) ? waiting : null;
  const notCalculated = none(endedState
    ? <><Badge data-run-value-state="not-calculated">Not calculated</Badge> <span data-run-value-ended="">{endedState}</span></>
    : <Badge data-run-value-state="not-calculated">Not calculated</Badge>);
  const valueBox = waiting || !valueKnown ? notCalculated : amount ? { value: money(amount), context: (
    <>
    <span title={`${phrase} (${counts})`} className="flex flex-wrap items-center gap-x-1.5">
      <span data-run-dot="" aria-hidden="true" className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: calculated ? 'var(--color-success-fg)' : 'var(--color-warning-fg)' }} />
      <span data-run-phrase="" className="whitespace-nowrap">{phrase}</span>
      <span data-run-phrase="" className="whitespace-nowrap">{`· ${counts}`}</span>
    </span>
    <RunValueKinds value={value} className="mt-0.5" />
    </>) } : none(<Badge data-run-value-state="not-calculated">not calculated yet</Badge>);
  const savedBox = waiting ? none(waiting) : !consultantPrefs().enabled || !got.amount ? none('not counted') : { value: moneyText(got.currency, got.amount), context: `${got.hours} consultant hours` };
  return (
    <div data-run-boxes="" data-run-value="" className={`${RUN_COLS} w-[42rem] shrink-0 max-md:w-full max-md:grid-cols-1`}>
      <StatBox metric="score" label="Average score" hooks={{ 'data-score-box': '' }} {...scoreBox} />
      <StatBox metric="value" label={RUN_VALUE_LABEL} hooks={{ ...(amount && !waiting ? { 'data-run-value-box': '' } : {}) }} figureHooks={amount && !waiting ? { 'data-run-value-total': '', 'data-run-value-state': calculated ? 'calculated' : 'estimated' } : {}} {...valueBox} />
      <StatBox metric="saved" label="Discovery effort saved" hooks={{ role: 'button', tabIndex: 0, 'aria-expanded': hours, 'data-saved-open': '', onClick: (e) => { e.stopPropagation(); setHours(!hours); }, onKeyDown: (e) => { e.stopPropagation(); if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setHours(!hours); } } }} {...savedBox} />
      {hours && <div className="pointer-events-auto relative z-10 col-span-3 rounded-lg border border-border bg-surface p-3"><ConsultantHours counts={consultantN} /></div>}
    </div>
  );
}

// `runs`: the finished runs, each { uses, mvps, score, value }.
export function OverallBand({ runs, valueKnown, all, hideValue = false }) {
  const [draft, setDraft] = useState(null);
  const [editing, setEditing] = useState(false);
  const overrides = draft || consultantPrefs().overrides;
  const uses = runs.reduce((a, r) => a + r.uses, 0);
  const scored = runs.filter((r) => r.score != null && r.uses > 0);
  const weight = scored.reduce((a, r) => a + r.uses, 0);
  const score = weight ? scored.reduce((a, r) => a + r.score * r.uses, 0) / weight : null;
  const withValue = runs.filter((r) => runAmount(r.value));
  // REQ-454: the server's all-runs total counts the latest run of each business and overlapping value once; never a client sum of every run.
  const total = runAmount(all);
  const counts = consultantCounts({ useCases: uses, mvpsLive: runs.reduce((a, r) => a + r.mvps, 0), docs: runs.reduce((a, r) => a + (r.docs || 0), 0) });
  const got = consultantSaved(counts, overrides);
  const across = `across ${plural(uses, 'use case')} in ${plural(runs.length, 'run')}`;
  return (
    <div data-overall="" className="space-y-3">
      <div className={`${RUN_COLS} !gap-4`}>
        <StatBox metric="score" size="lg" label="Overall score" value={score == null ? null : score.toFixed(1)} context={score == null ? 'none scored' : across} />
        {!hideValue && <StatBox metric="value" size="lg" label="Overall value" value={money(total)}
          context={!valueKnown ? 'loading' : <span title={`3-year value of ${plural(withValue.length, 'run')} with value`}>{`${runs.length - withValue.length} not calculated`}</span>} />}
        <StatBox metric="saved" size="lg" label="Overall saved" value={consultantPrefs().enabled && got.amount ? moneyText(got.currency, got.amount) : null}
          context={<>{consultantPrefs().enabled ? `${got.hours} h × ${moneyText(got.currency, got.rate_per_hour)}/h` : 'not counted'} <button data-variant="secondary" type="button" data-overall-change="" className="inline-flex min-h-6 items-center underline" onClick={() => setEditing((on) => !on)}>Change</button></>} />
      </div>
      {editing && <div className="rounded-lg border border-border bg-surface p-3"><ConsultantHours counts={counts} onDraft={setDraft} /></div>}
    </div>
  );
}

export function RunSort({ sort, onSort }) {
  return (
    <div data-run-sort="" role="group" aria-label="Sort runs" className="inline-flex rounded-lg border border-border bg-surface p-0.5">
      {[['recent', 'Recent', Clock], ['value', 'Value', CircleDollarSign]].map(([key, label, Icon]) => (
        <button data-variant="secondary" key={key} type="button" aria-pressed={sort === key} onClick={() => onSort(key)}
          className={`inline-flex min-h-14 min-w-20 flex-col items-center justify-center gap-0.5 rounded-md px-3 py-1 text-xs font-semibold ${sort === key ? 'bg-bg-subtle text-text-primary' : 'text-text-secondary'}`}>
          <Icon size={14} aria-hidden="true" />{label}
        </button>
      ))}
    </div>
  );
}
