import { useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { moneyText } from './ValueBox';
import ValueInfo from './ValueInfo';
import Badge from './ui/Badge';
import { metricStyle } from '../lib/metricStyle.js';
import { outsideValueRange } from '../lib/valueBulk.js';
import { valueChips } from '../lib/valueLedger';
import { plural as pluralOf } from '../lib/plural';
import { STATUS_LABELS, statusCounts, statusLabelOf } from '../lib/valueLabels';
import AVERAGES from '../../../backend/lib/fxAverages.json';
import { expectedRoiText } from '../lib/expectedRoi';
import { consultantSaved, consultantPrefs, consultantCounts, CONSULTANT_COPY } from '../lib/consultantSaved';
import { ConsultantHours } from './ConsultantHours';

// REQ-439: a total box, a calculated vs estimated bar, a second bar, and a table. Used for one run and for all runs.
// Amounts are per currency; two currencies show two totals, never one converted number.
const GREEN = 'color-mix(in srgb, var(--color-success) 60%, black)'; // white text on it needs 4.5:1
const AMBER = 'var(--color-warning)';
// REQ-576: the status dot sits on the neutral card, so it takes the foreground tokens (>= 3:1 on the surface in light and dark).
const DOT_GREEN = 'var(--color-success-fg)';
const DOT_AMBER = 'var(--color-warning-fg)';
const PALETTE = ['var(--color-error-solid)', 'color-mix(in srgb, var(--color-info) 80%, black)', 'color-mix(in srgb, color-mix(in srgb, var(--color-info) 50%, var(--color-error-solid)) 80%, black)', 'color-mix(in srgb, color-mix(in srgb, var(--color-info) 50%, var(--color-success)) 75%, black)', 'color-mix(in srgb, var(--color-warning) 60%, black)'];

// FX-34 (W16 D1/D8): a segment label that does not fit its segment is hidden; the tooltip and the legend under the bar carry it.
// The first render guesses from the text length (the bar is at most 576px wide); after layout the real widths decide.
const BAR_PX = 576;
const CHAR_PX = 6.5;
const guessHidden = (p, total) => `${p.name} ${p.text}`.length * CHAR_PX + 8 > (p.value / total) * BAR_PX;

// REQ-489/REQ-165: the one name of a run's total business value, on the Results header, the Start/Runs run cards and the run value line.
export const RUN_VALUE_LABEL = 'Business value at stake';

export function Bar({ parts, label }) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  const ref = useRef(null);
  const [tooWide, setTooWide] = useState({});
  useLayoutEffect(() => {
    const measure = () => {
      const next = {};
      for (const seg of ref.current?.querySelectorAll('[data-bar-segment]') || []) {
        const text = seg.querySelector('[data-bar-label]');
        if (text && text.scrollWidth > seg.clientWidth) next[seg.getAttribute('data-bar-segment')] = true;
      }
      setTooWide((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [parts, total]);
  return (
    <div className="mt-2">
      <p className="text-caption text-text-secondary">{label}</p>
      <div ref={ref} role="img" aria-label={`${label}: ${parts.map((p) => `${p.name} ${p.text}`).join(', ')}`} className="mt-0.5 flex h-6 w-full max-w-xl overflow-hidden rounded-md bg-bg-subtle">
        {total > 0 && parts.filter((p) => p.value > 0).map((p) => {
          const hidden = guessHidden(p, total) || Boolean(tooWide[p.name]);
          return (
            <div key={p.name} data-bar-segment={p.name} data-label-hidden={hidden ? 'true' : 'false'} title={`${p.name} ${p.text}`}
              style={{ width: `${(100 * p.value) / total}%`, background: p.color }} className="flex min-w-0 items-center justify-center overflow-hidden px-1 text-caption text-white">
              <span data-bar-label="" className="whitespace-nowrap" style={hidden ? { visibility: 'hidden' } : undefined}>{p.name} {p.text}</span>
            </div>
          );
        })}
      </div>
      <p data-bar-legend={label} className="mt-0.5 flex flex-wrap gap-x-3 text-caption text-text-secondary">
        {parts.map((p) => (
          <span key={p.name} className="inline-flex items-center gap-1"><span aria-hidden="true" className="inline-block h-2 w-2 rounded-sm" style={{ background: p.color }} />{`${p.name} ${p.text}`}</span>
        ))}
      </p>
    </div>
  );
}

export function TotalBox({ label, totals, sub }) {
  return (
    <div data-value-total="" data-metric="value" className="flex min-w-[9rem] flex-col items-center justify-center rounded-xl border border-border bg-surface px-4 py-3 text-center">
      <span className="text-caption tracking-wide text-text-primary">{label}{totals.length > 0 && <ValueInfo />}</span>
      {totals.length ? totals.map((t) => <span key={t.currency} data-total-amount="" className="text-[22px] font-extrabold tabular-nums text-text-primary">{moneyText(t.currency, t.amount)}</span>)
        : <span data-total-amount="" className="text-[22px] font-extrabold text-text-tertiary">None yet</span>}
      <span className="text-caption text-text-secondary">{sub}</span>
      <span className="text-caption text-text-secondary">Per year</span>
    </div>
  );
}

const TEAL = 'color-mix(in srgb, color-mix(in srgb, var(--color-info) 50%, var(--color-success)) 75%, black)';
// FX-34 (W16 D8): the bar shows every share of the total: calculated, estimated and, when there is one, measured.
// RC6-B-07: `shown` is the provisional sum per currency when some provisional value is not counted (shared or outside the range): the
// legend names that sum instead of a bare $0; the bar still draws what the total counts.
const split = (totals, shown = {}) => totals.flatMap((t) => {
  const tag = totals.length > 1 ? ` ${t.currency}` : '';
  const named = (f) => (f === 'estimated' ? shown : {})[t.currency];
  const part = (name, f, color) => ({ name: `${name}${tag}`, value: Number(t[f]) || 0, text: moneyText(t.currency, named(f) != null ? named(f) : Number(t[f]) || 0), color });
  return [part(STATUS_LABELS.calculated, 'calculated', GREEN), part(STATUS_LABELS.estimated, 'estimated', AMBER), ...(Number(t.measured) > 0 ? [part('Measured', 'measured', TEAL)] : [])];
});


const plural = (n, one, many) => (n === 1 ? one : many);

// REQ-448, REQ-454: what the total leaves out and what it counts once.
const rangeOf = (cur) => `${moneyText(cur, 1e5)} to ${moneyText(cur, 1e8)}`;
export function CountNotes({ run, useCases = null }) {
  const out = (run.excluded || []).reduce((s, e) => s + (Number(e.n) || 0), 0);
  const shared = Number(run.n_shared) || 0;
  // c40 valrange: the cards flag every shown amount outside the range, so the header counts the ones it still adds up (calculated ones).
  const flagged = Object.values(useCases || {}).filter((u) => u && u.counted !== false && ['estimated', 'calculated'].includes(u.status) && outsideValueRange(u.amount)).length;
  if (!out && !shared && !flagged) return null;
  return (
    <div data-value-count-notes="" className="mt-2 text-caption text-text-secondary">
      {out > 0 && <p>{`${out} ${plural(out, 'estimate', 'estimates')} outside ${rangeOf((run.excluded || [])[0]?.currency)} not counted: check the numbers`}</p>}
      {flagged > 0 && <p>{`${flagged} ${plural(flagged, 'value', 'values')} outside ${rangeOf((run.excluded || [])[0]?.currency || 'USD')}: check the numbers`}</p>}
      {shared > 0 && <p>{`${shared} shared ${plural(shared, 'value', 'values')} counted once`}</p>}
    </div>
  );
}

// RC6-B-07: the provisional values the total leaves out, each with its plain reason, and their sum per currency.
// RC7-B-14: every amount a use case adds less than it is worth (counted once, outside the range, scaled by the run review) is left out of the
// total, so the split names the raw sums and one line names the sum not counted: Reviewed + Provisional - not counted = the header total.
export function provisionalOf(useCases, nameOf) {
  const sums = { estimated: {} };
  const leftOut = {};
  const notes = [];
  for (const [id, u] of Object.entries(useCases || {})) {
    if (!u || !['estimated', 'calculated'].includes(u.status) || !Number.isFinite(Number(u.amount))) continue;
    if (u.status === 'estimated') sums.estimated[u.currency] = (sums.estimated[u.currency] || 0) + Number(u.amount);
    const kept = u.counted === false ? 0 : Number.isFinite(Number(u.counted_amount)) ? Number(u.counted_amount) : Number(u.amount);
    const lost = Math.round((Number(u.amount) - kept) * 100) / 100;
    if (!(lost > 0)) continue;
    leftOut[u.currency] = (leftOut[u.currency] || 0) + lost;
    if (u.status !== 'estimated') continue;
    const why = u.overlap && u.overlap.counted === false ? `counted once under ${nameOf?.(u.overlap.with) || u.overlap.with}`
      : u.counted === false ? `outside ${rangeOf(u.currency)}, not counted` : `${moneyText(u.currency, kept)} counted`;
    notes.push(`${moneyText(u.currency, u.amount)} ${nameOf?.(id) || id}: ${why}`);
  }
  const left = Object.keys(leftOut).length > 0;
  return { shown: left ? sums.estimated : {}, notes, leftOut };
}

// One run: run = C6 run block, useCases = C6 use_cases, nameOf(id).
export function RunValuePanel({ run, useCases, nameOf, counts }) {
  const provisional = provisionalOf(useCases, nameOf);
  const byVerb = (run.by_verb || []).map((v, k) => ({ name: v.verb, value: Number(v.amount) || 0, text: moneyText(v.currency, v.amount), color: PALETTE[k % PALETTE.length] }));
  return (
    <section aria-label="Business value this run's use cases could realize" data-value-run-panel="" className="mb-4 rounded-xl border border-border bg-surface p-4">
      <h2 className="text-base font-bold text-text-primary">Business value this run&apos;s use cases could realize</h2>
      <p className="text-[12px] text-text-secondary">The sum of every use case&apos;s value in this run. Use cases with no value yet add nothing.</p>
      <div className="mt-3 flex flex-wrap items-start gap-4">
        <TotalBox label="BUSINESS VALUE" totals={run.totals || []} sub={statusCounts(run.n_calculated, run.n_estimated)} />
        <div className="min-w-0 flex-1 basis-60">
          <RunValueKinds value={run} className="text-[12px] text-text-secondary" />
          <Bar parts={split(run.totals || [], provisional.shown)} label={`${STATUS_LABELS.calculated}s vs ${STATUS_LABELS.estimated.toLowerCase()}s`} />
          {Object.keys(provisional.leftOut).length > 0 && <p data-left-out="" className="mt-0.5 text-caption text-text-secondary">{Object.entries(provisional.leftOut).map(([c, n]) => `${moneyText(c, n)} left out of the total`).join(' · ')}</p>}
          {provisional.notes.length > 0 && <p data-provisional-note="" className="mt-0.5 text-caption text-text-secondary">{provisional.notes.join(' · ')}</p>}
          <Bar parts={byVerb} label="By kind of value" />
          <CountNotes run={run} useCases={useCases} />
          <p className="mt-2 text-caption text-text-secondary">{`${pluralOf(counts?.useCases ?? run.n, 'use case')} · ${statusCounts(run.n_calculated, run.n_estimated)} · ${counts?.notWorkedOut ?? run.n_none} not worked out yet`}</p>
        </div>
      </div>
    </section>
  );
}

// All runs: reply = C6 without session_id: { runs, all, truncated }. REQ-487: the number only, no per-run list.
export function AllRunsValuePanel({ reply, total = 0, onClose }) {
  const all = reply.all || { totals: [] };
  return (
    <section aria-label="Value across runs" data-value-all-panel="" data-value-overall="" className="relative mb-4 rounded-xl border border-border bg-surface p-4">
      {onClose && <button type="button" aria-label="Close value across all runs" onClick={onClose} className="absolute end-3 top-3 rounded p-1 text-text-secondary hover:bg-bg-subtle hover:text-text-primary"><X size={16} aria-hidden="true" /></button>}
      <h2 className="pe-8 text-base font-bold text-text-primary">Business value across all runs</h2>
      {reply.truncated && total > (reply.cap || (reply.runs || []).length) && <p className="text-[12px] text-text-secondary">{`The total counts only the newest ${reply.cap || (reply.runs || []).length} of ${total} runs`}</p>}
      <div className="mt-3 flex flex-wrap items-start gap-4">
        <TotalBox label="ALL RUNS" totals={all.totals || []} sub={statusCounts(all.n_calculated ?? 0, all.n_estimated ?? 0)} />
        <div className="min-w-0 flex-1">
          <RunValueKinds value={all} className="text-[12px] text-text-secondary" />
        </div>
      </div>
    </section>
  );
}

// FX-34b (REQ-078, REQ-096, REQ-451): what the run value also says: what the MVPs saved, the non-money kinds (hours, counts) and how many
// MVPs it is from. Nothing renders for a run with no measured MVP.
export function RunValueKinds({ value, className = '', separate = false }) {
  const saved = valueChips(value?.saved, Infinity).shown;
  const chips = valueChips(value?.kinds, Infinity).shown;
  const mvps = Number(value?.n_mvps) || 0;
  if (!saved.length && !chips.length && !mvps) return null;
  return (
    <span data-value-kinds="" className={`flex flex-wrap items-center gap-x-3 gap-y-1 ${className}`}>
      {saved.length > 0 && <span>Saved <span data-value-headline="saved" className="font-bold tabular-nums text-success-fg">{saved.map((c) => c.text).join(separate ? ' · ' : ' + ')}</span></span>}
      {chips.map((c) => <span key={`${c.kind}:${c.unit}`} data-value-chip={c.unit} data-value-kind={c.kind} className="rounded-md border border-border px-1.5 py-0.5 tabular-nums">{c.text}</span>)}
      {mvps > 0 && <span data-value-mvps="">{`from ${pluralOf(mvps, 'MVP')}`}</span>}
    </span>
  );
}

// FX-34 (W16 D2/D3/D9): one line for the value of a run, from the run value the server computes once (valueTotals.runValueOf).
// The Start bars, the run card and the Review header all render it, so they cannot disagree.
// REQ-103: several currencies read as ONE figure in the chosen currency (default: the largest), at the saved average rates (backend/lib/fxRates.js
// uses the same file); null when a code has no saved rate, so the per-currency sum stays.
const PER_USD = { ...AVERAGES.per_usd, ...AVERAGES.pegged.per_usd };
// The rates the server used (value.rates, units of value.currency per 1 code) come first; the saved averages here are the offline fallback.
const fxTo = (from, to, sent) => (from === to ? 1 : sent?.rates?.[from] && sent.currency === to ? sent.rates[from] : PER_USD[from] && PER_USD[to] ? PER_USD[to] / PER_USD[from] : null);
const FX_LABEL = { today: "at today's rates", typed: 'at your rates' };
export function unifiedTotal(totals, chosen = '', sent = null) {
  const list = totals || [];
  const to = chosen || [...list].sort((a, b) => b.amount - a.amount)[0]?.currency;
  if (list.length < 2 || list.some((t) => fxTo(t.currency, to, sent) === null)) return null;
  return { currency: to, amount: list.reduce((a, t) => a + t.amount * fxTo(t.currency, to, sent), 0) };
}
export function RunValueTotal({ value, neutral = false, separate = false }) { // separate: each currency on its own, as the Overview totals show them
  const totals = value?.totals || [];
  if (!totals.length) return <Badge data-run-value-state="not-calculated">Not calculated</Badge>;
  // Green when the total is calculated, amber when any of it is only estimated.
  const calculated = Number(value?.n_calculated) > 0 && !(Number(value?.n_estimated) > 0);
  const one = separate ? null : unifiedTotal(totals, value?.currency, value);
  return (
    <span data-run-value-total="" data-run-value-state={calculated ? 'calculated' : 'estimated'} className={neutral ? 'text-text-primary' : calculated ? 'text-success-fg' : 'text-warning-fg'}>
      {one ? moneyText(one.currency, one.amount) : totals.map((t) => moneyText(t.currency, t.amount)).join(' + ')}
      {one && <span data-run-fx="" className="ms-1 text-caption font-normal text-text-secondary">{FX_LABEL[value?.rates_source] || 'at saved average rates'}</span>}
      {value?.review && value.review.ai_checked === false && <span data-run-not-ai-checked="" className="ms-1 text-caption font-normal text-text-secondary">Not checked by AI</span>}
      <ValueInfo />
    </span>
  );
}

const shortCounts = (value) => {
  const calc = Number(value?.n_calculated) || 0;
  const est = Number(value?.n_estimated) || 0;
  const parts = [calc > 0 && `${calc} calculated`, est > 0 && `${est} ${est === 1 ? 'estimate' : 'estimates'}`].filter(Boolean);
  return parts.length ? parts.join(' + ') : '0 estimates';
};

// REQ-594k (530 W1/W3): what the run saved against consultant cost, green, with the honesty line under the figure. Nothing when the Settings tick is off.
// REQ-659: the figure is a button that opens the hours behind it (ConsultantHours), as on the run row and the run header.
export function ConsultantSavedBox({ got: raw, counts, currency = '', className = '' }) {
  const [open, setOpen] = useState(false);
  if (!consultantPrefs().enabled || !raw.amount) return null;
  const k = currency ? fxTo(raw.currency, currency) : 1; // REQ-103: shown in the chosen currency
  const got = k && k !== 1 ? { ...raw, currency, amount: raw.amount * k, rate_per_hour: raw.rate_per_hour * k } : raw;
  return (
    <div data-inspire-value-box="" data-consultant-saved="" data-metric="saved" className={`inline-flex min-w-[8rem] flex-col rounded-lg border px-3 py-1.5 ${metricStyle('saved').box} ${className}`}>
      <span className="font-semibold uppercase tracking-wide text-text-secondary">Discovery effort saved</span>
      {counts ? <button data-variant="secondary" type="button" data-consultant-open="" aria-expanded={open} aria-label="Discovery cost: show the hours" onClick={() => setOpen(!open)} className="self-start text-start text-[18px] font-extrabold tabular-nums text-success-fg underline decoration-dotted underline-offset-4">{moneyText(got.currency, got.amount)}</button> : <span className="text-[18px] font-extrabold tabular-nums text-success-fg">{moneyText(got.currency, got.amount)}</span>}
      <span className="text-caption text-text-secondary">{`${got.hours} hours at ${moneyText(got.currency, got.rate_per_hour)} an hour`}</span>
      <span className="text-caption text-text-secondary">{CONSULTANT_COPY}</span>
      {open && counts && <ConsultantHours counts={counts} className="mt-2 border-t border-border pt-2" />}
    </div>
  );
}

export function ExpectedRoiBox({ roi, className = '' }) {
  const text = expectedRoiText(roi);
  if (!text) return null;
  return (
    <div data-expected-roi="" className={`inline-flex min-w-[8rem] flex-col rounded-lg border border-border px-3 py-1.5 ${className}`}>
      <span className="font-semibold uppercase tracking-wide text-text-secondary">Expected ROI</span>
      <span className="text-[18px] font-extrabold tabular-nums">{text.headline}</span>
      <span className="text-caption text-text-secondary">{text.note}</span>
    </div>
  );
}

// REQ-488, REQ-631: the run's total in the value-red box (metricStyle, a light red tint; the amount stays dark ink). The green/amber dot and word say calculated or estimated.
export function RunValueLine({ value, label = RUN_VALUE_LABEL, className = '', compact = false, plain = false, mvpsLive }) {
  const totals = value?.totals || [];
  // F18: a caller that knows the run's live MVPs passes mvpsLive; without it the value's own MVP build count is the fallback.
  const counts = consultantCounts({ useCases: value?.n ?? Number(value?.n_calculated || 0) + Number(value?.n_estimated || 0), mvpsLive: mvpsLive ?? value?.n_mvps, docs: value?.n_docs }); // REQ-594k: n_docs is the run's documents from the portfolio
  const calculated = Number(value?.n_calculated) > 0 && !(Number(value?.n_estimated) > 0);
  const n = value ? statusCounts(value.n_calculated ?? 0, value.n_estimated ?? 0) : '';
  return (
    <div data-run-value="" className={`text-caption text-text-secondary ${className}`}>
      {totals.length > 0 ? (
        <div data-run-value-box="" data-metric="value" className={`inline-flex min-w-[8rem] flex-col rounded-lg border px-3 py-1.5 ${metricStyle('runValue').box}`}>
          <span data-run-phrase="" className={`font-semibold uppercase tracking-wide text-text-secondary ${compact ? 'whitespace-nowrap' : ''}`}>{label}</span>
          <span className="text-[18px] font-extrabold tabular-nums"><RunValueTotal value={value} neutral /></span>
          {compact ? (
            // Narrow column: the dot sits inline before short phrases, each kept whole; the full wording is the tooltip.
            <span title={`${statusLabelOf(calculated ? 'calculated' : 'estimated').toLowerCase()} (${n})`} className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-caption text-text-secondary">
              <span data-run-dot="" aria-hidden="true" className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: calculated ? DOT_GREEN : DOT_AMBER }} />
              <span data-run-phrase="" className="whitespace-nowrap">{statusLabelOf(calculated ? 'calculated' : 'estimated').toLowerCase()}</span>
              <span data-run-phrase="" className="whitespace-nowrap">{`· ${shortCounts(value)}`}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-caption text-text-secondary">
              <span data-run-dot="" aria-hidden="true" className="inline-block h-2 w-2 rounded-full" style={{ background: calculated ? DOT_GREEN : DOT_AMBER }} />{statusLabelOf(calculated ? 'calculated' : 'estimated').toLowerCase()}
              <span>{`(${n})`}</span>
            </span>
          )}
        </div>
      ) : (
        <RunValueTotal value={value} />
      )}
      <RunValueKinds value={value} className="mt-1" />
      {totals.length > 0 && <ExpectedRoiBox roi={value?.roi} className="mt-1 ml-0" />}
      {totals.length > 0 && <ConsultantSavedBox counts={plain ? undefined : counts} got={consultantSaved(counts, consultantPrefs().overrides)} currency={unifiedTotal(totals, value?.currency)?.currency} className="mt-1 ms-2 align-top" />}
    </div>
  );
}
