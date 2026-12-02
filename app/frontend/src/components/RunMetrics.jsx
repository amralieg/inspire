import { useState } from 'react';
import { Clock, CircleDollarSign } from 'lucide-react';
import StatBox from './StatBox';
import { ConsultantHours } from './ConsultantHours';
import { moneyText } from './ValueBox';
import { unifiedTotal } from './ValueTotalsPanel';
import { consultantSaved, consultantPrefs } from '../lib/consultantSaved';
import { plural } from '../lib/plural';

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

export function RunColumnHeads() {
  return (
    <div data-run-heads="" aria-hidden="true" className={`${RUN_COLS} w-[42rem] shrink-0 ms-auto pe-5 text-caption font-semibold uppercase tracking-wide text-text-tertiary`}>
      <span>Average score</span><span>Total value</span><span>Discovery cost saved</span>
    </div>
  );
}

export function RunBoxes({ status, score, value, valueKnown, uses, mvps }) {
  const waiting = WAITING[status];
  const amount = waiting ? null : runAmount(value);
  const got = consultantSaved({ use_cases: uses, mvps }, consultantPrefs().overrides);
  const none = (why) => ({ value: null, context: why });
  const scoreBox = waiting ? none(waiting) : score == null ? none('not scored') : { value: score.toFixed(1), context: 'average Inspire score' };
  const valueBox = waiting ? none(waiting) : !valueKnown ? none('loading') : amount ? { value: money(amount), context: Number(value?.n_calculated) > 0 && !(Number(value?.n_estimated) > 0) ? 'calculated' : 'provisional' } : none('not calculated yet');
  const savedBox = waiting ? none(waiting) : !consultantPrefs().enabled || !got.amount ? none('not counted') : { value: moneyText(got.currency, got.amount), context: `${got.hours} consultant hours` };
  return (
    <div data-run-boxes="" className={`${RUN_COLS} w-[42rem] shrink-0`}>
      <StatBox metric="score" label="Average score" {...scoreBox} />
      <StatBox metric="value" label="Total value" {...valueBox} />
      <StatBox metric="saved" label="Discovery cost saved" {...savedBox} />
    </div>
  );
}

// `runs`: the finished runs, each { uses, mvps, score, value }.
export function OverallBand({ runs, valueKnown }) {
  const [draft, setDraft] = useState(null);
  const [editing, setEditing] = useState(false);
  const overrides = draft || consultantPrefs().overrides;
  const uses = runs.reduce((a, r) => a + r.uses, 0);
  const scored = runs.filter((r) => r.score != null && r.uses > 0);
  const weight = scored.reduce((a, r) => a + r.uses, 0);
  const score = weight ? scored.reduce((a, r) => a + r.score * r.uses, 0) / weight : null;
  const withValue = runs.filter((r) => runAmount(r.value));
  const flat = withValue.map((r) => runAmount(r.value));
  const same = flat.every((a) => a.currency === flat[0].currency);
  const total = !flat.length ? null : same ? { currency: flat[0].currency, amount: flat.reduce((a, x) => a + x.amount, 0) } : unifiedTotal(flat);
  const counts = { use_cases: uses, mvps: runs.reduce((a, r) => a + r.mvps, 0) };
  const got = consultantSaved(counts, overrides);
  const across = `across ${plural(uses, 'use case')} in ${plural(runs.length, 'run')}`;
  return (
    <div data-overall="" className="space-y-3">
      <div className={`${RUN_COLS} !gap-4`}>
        <StatBox metric="score" size="lg" label="Overall average score" value={score == null ? null : score.toFixed(1)} context={score == null ? 'no scored use case yet' : across} />
        <StatBox metric="value" size="lg" label="Overall value" value={money(total)}
          context={!valueKnown ? 'loading' : `3-year value of ${plural(withValue.length, 'run')} with value · ${runs.length - withValue.length} not calculated`} />
        <StatBox metric="saved" size="lg" label="Overall discovery cost saved" value={got.amount ? moneyText(got.currency, got.amount) : null}
          context={<>{`${got.hours} consultant hours × ${moneyText(got.currency, got.rate_per_hour)}/h`} <button type="button" data-overall-change="" className="underline" onClick={() => setEditing((on) => !on)}>Change</button></>} />
      </div>
      {editing && <div className="rounded-lg border border-border bg-surface p-3"><ConsultantHours counts={counts} onDraft={setDraft} /></div>}
    </div>
  );
}

export function RunSort({ sort, onSort }) {
  return (
    <div data-run-sort="" role="group" aria-label="Sort runs" className="inline-flex rounded-lg border border-border bg-surface p-0.5">
      {[['recent', 'Recent', Clock], ['value', 'Value', CircleDollarSign]].map(([key, label, Icon]) => (
        <button key={key} type="button" aria-pressed={sort === key} onClick={() => onSort(key)}
          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${sort === key ? 'bg-bg-subtle text-text-primary' : 'text-text-secondary'}`}>
          <Icon size={14} aria-hidden="true" />{label}
        </button>
      ))}
    </div>
  );
}
