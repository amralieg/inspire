import { useEffect, useRef, useState } from 'react';
import { Pencil } from 'lucide-react';
import { EDIT_BTN } from './UseCaseNameEditor';
import ValueEditPanel from './ValueEditPanel';
import { valueChips } from '../lib/valueLedger';
import { wholeText } from '../lib/targetKpi';
import { VALUE_DISCLAIMER, statusLabel, threeDigits } from '../lib/valueLabels';
import { ValueCheckNote } from './ValueCheckNote.jsx';
import { metricStyle } from '../lib/metricStyle';
import { shownCheck } from '../lib/valueBulk.js';

// REQ-438: the value box beside the Inspire score box on a card (REQ-524: the filled one; the score box is plain). Same size as the score box. States: none, estimated, calculated,
// out of date (stale), no data. Pure display: the numbers come from the server (answers, totals), never from a formula here.
const stop = (e) => e.stopPropagation();
const stopKeys = (e) => { if (e.key !== 'Escape') e.stopPropagation(); }; // the Edit value dialog is a React child of the box: Escape must reach useModal
// implement#9 / value#9 (REQ-608): red is for the one primary action; the value tile and the Calculate tile are neutral and outlined.
const NEUTRAL = 'border-solid border-border bg-surface text-text-primary';
const OUTLINE = `${NEUTRAL} cursor-pointer hover:bg-bg-subtle`;
export const BOX = 'relative flex h-[7.5rem] w-[8.5rem] shrink-0 flex-col items-center justify-center rounded-xl border-2 text-center leading-tight';

// REQ-516: the Review row's compact box, the same size for the score and the value.
export const ROW_BOX = 'relative flex h-[8rem] w-[7.5rem] shrink-0 flex-col items-center justify-center rounded-xl border-2 text-center leading-tight';

// REQ-432: an amount carries three significant digits at most ($405,556 reads $406K).
export const moneyText = (unit, amount) => valueChips([{ kind: 'money', unit: unit || 'USD', amount: threeDigits(Number(amount)) }]).shown[0]?.text || '';

// What the box shows, from the best source: the saved shape-2 value, then an old-shape value, then the totals row.
export function boxModel({ yearly = null, summary = null, status = '' } = {}) {
  const st = status || summary?.status || '';
  if (st === 'no_data') return { state: 'no_data' };
  // FX-34 (REQ-448, W16 D5/D18): an estimate saved before Inspire planned each use case on its own data is never shown as current.
  // A value calculated since (the saved yearly says so) wins over the totals read that has not caught up yet.
  // RC7W-W9-03: a saved value past the REQ-654 cap (the server flags it too_large) is never shown, calculated or not.
  if (yearly?.too_large) return { state: 'not_estimated', reason: summary?.reason || 'The saved amount is too large to be a yearly value of one use case: calculate it again.' };
  if (st === 'not_estimated' && !yearly?.calculated) return { state: 'not_estimated', reason: summary?.reason || '' };
  const pick = (verb, unit, amount, calculated, stale = false) => ({ state: stale ? 'stale' : calculated ? 'calculated' : 'estimated', verb, unit, amount: Number(amount), calculated, stale });
  // REQ-440: the MVP's measured money wins over a saved or estimated value.
  if (st === 'measured' && summary && Number.isFinite(Number(summary.amount))) return { state: 'measured', verb: summary.verb, unit: summary.currency, amount: Number(summary.amount), calculated: false, stale: false };
  if (yearly?.total && Number.isFinite(Number(yearly.total.amount))) {
    return pick(yearly.verb, yearly.total.unit, yearly.total.amount, Boolean(yearly.calculated), Boolean(yearly.stale));
  }
  const first = Array.isArray(yearly?.entries) ? valueChips(yearly.entries, 1).shown[0] : null;
  if (first) return pick(yearly.verb, first.unit, first.amount, false);
  if (summary && (st === 'calculated' || st === 'estimated') && Number.isFinite(Number(summary.amount))) {
    return pick(summary.verb, summary.currency, summary.amount, st === 'calculated');
  }
  return { state: 'none' };
}

// The amount counts up to a new figure over half a second (no motion when the person asks for less, and none in a hidden tab, where rAF never ticks).
function useCountUp(target) {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (from.current === target) return undefined;
    const start = from.current;
    const reduce = typeof window !== 'undefined' && (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.hidden);
    if (reduce) { from.current = target; setShown(target); return undefined; }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / 500);
      setShown(start + (target - start) * k);
      if (k < 1) raf = requestAnimationFrame(tick); else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    const settle = () => { if (document.hidden) { cancelAnimationFrame(raf); from.current = target; setShown(target); } };
    document.addEventListener('visibilitychange', settle);
    return () => { document.removeEventListener('visibilitychange', settle); cancelAnimationFrame(raf); from.current = target; };
  }, [target]);
  return shown;
}

const TAGS = {
  calculated: ['✓ REVIEWED', 'border-success/40 bg-surface text-success-fg'],
  estimated: ['PROVISIONAL', 'border-warning/40 bg-surface text-warning-fg'],
  measured: ['MEASURED', 'border-success/40 bg-surface text-success-fg'],
  stale: ['DATA CHANGED', 'border-warning/40 bg-surface text-warning-fg'],
};

// The status pill always sits inside the box (REQ-524): in the row (inset, REQ-511 A6) it is pinned at the bottom with the pencil inside; in the card box it
// follows "Per year" in the flow, so it never rests on the border and overlaps no text.
export default function ValueBox({ yearly = null, summary = null, status = '', canCalculate = false, onCalculate, onEdit, onManual, onHistory, readOnly = false, inset = false, calculating = false, queued = false, reason = '', onRetry = null }) {
  const phase = calculating ? 'Calculating…' : queued ? 'Waiting in line…' : '';
  const glow = calculating ? { 'data-value-calculating': 'on' } : {};
  const m = boxModel({ yearly, summary, status });
  const editable = !readOnly && onEdit && m.state !== 'measured';
  const SZ = inset ? ROW_BOX : BOX; // RC7W-W3-02: one size with the score box, tall enough for the Edit strip (RC11K3-K05-02), so it never covers the verb
  const [panel, setPanel] = useState(false);
  const amount = useCountUp(m.amount ?? 0);
  const last = useRef(m.amount);
  const [pulse, setPulse] = useState(false);
  useEffect(() => {
    if (last.current !== m.amount && last.current != null && m.amount != null) { setPulse(true); const t = setTimeout(() => setPulse(false), 1400); last.current = m.amount; return () => clearTimeout(t); }
    last.current = m.amount;
    return undefined;
  }, [m.amount]);
  if (m.state === 'no_data') {
    return <div data-value-box="" data-value-box-state="no_data" className={`${SZ} border-border bg-bg-subtle text-text-tertiary`}><span className="px-2 text-caption">No data to count</span></div>;
  }
  if (m.state === 'not_estimated') {
    const why = m.reason || 'This use case has no estimate of its own yet.';
    if (!canCalculate || readOnly) {
      return <div data-value-box="" data-value-box-state="not_estimated" title={why} className={`${SZ} border-border bg-bg-subtle text-text-secondary`}><span className="px-2 text-caption">Not estimated</span></div>;
    }
    return (
      <button data-variant="secondary" type="button" data-value-box="" data-value-box-state="not_estimated" data-value-calculate="" {...glow} title={why} onClick={(e) => { e.stopPropagation(); onCalculate?.(); }} onKeyDown={stop}
        className={`${SZ} ${OUTLINE}`}>
        <span className="text-caption font-semibold">Not estimated</span>
        <span {...(phase ? { 'data-value-phase': '' } : {})} className="text-caption font-semibold">{phase || 'Calculate again'}</span>
      </button>
    );
  }
  if (m.state === 'none') {
    if (!canCalculate || readOnly) return <div data-value-box="" data-value-box-state="none" className={`${SZ} border-border bg-bg-subtle text-text-secondary`}><span className="px-2 text-caption">No value yet</span></div>;
    const button = (
      <button data-variant="secondary" type="button" data-value-box="" data-value-box-state="none" data-value-calculate="" {...glow} onClick={(e) => { e.stopPropagation(); onCalculate?.(); }} onKeyDown={stop}
        className={`${SZ} ${OUTLINE}`}>
        {phase ? <span data-value-phase="" className="text-caption font-semibold">{phase}</span> : (<>
          <span className="text-[22px] leading-none">+</span>
          <span className="text-caption font-semibold">Calculate value</span>
          <span className="text-caption">at stake</span>
        </>)}
      </button>
    );
    // RC5-VAL-01: a row whose value was not measured says why, in the words the run recorded for it. The wrapper is always there so the button is not remounted when the reason arrives.
    return <div className="flex flex-col items-center gap-1">{button}{reason && <p data-value-reason="" title={reason} className="line-clamp-2 w-[7.5rem] text-center text-caption text-text-secondary">{reason}</p>}{reason && onRetry && <button data-variant="secondary" type="button" data-value-retry="" onClick={(e) => { e.stopPropagation(); onRetry(); }} onKeyDown={stop} className="inline-flex min-h-6 min-w-6 items-center justify-center text-caption font-semibold text-db-red-fg underline">Retry</button>}</div>;
  }
  // REQ-631: the value box is red like the Runs page (metricStyle value); the status pill keeps its own light fill.
  const fill = metricStyle('value').box;
  const amt = 'text-text-primary';
  const sub = 'text-text-secondary';
  const [tag, tagCls] = TAGS[m.state];
  // REQ-771: a number a person typed is shown exactly, not rounded to three digits.
  const exact = yearly?.manual ? (() => { try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: m.unit || 'USD', maximumFractionDigits: 0 }).format(m.amount); } catch { return null; } })() : null;
  const text = exact || moneyText(m.unit, amount);
  const check = m.state === 'measured' ? yearly?.check : shownCheck(yearly?.check, m.unit, m.amount);
  const note = <ValueCheckNote check={check} notCounted={!m.calculated && m.state !== 'measured'} />;
  const box = (
    <div data-value-box="" data-value-box-state={m.state} data-value-yearly="" {...glow} title={VALUE_DISCLAIMER} onClick={stop} onKeyDown={stopKeys}
      className={`${SZ} ${fill} ${inset ? (editable ? 'px-2 pt-[30px]' : 'px-2 pt-3') : editable ? 'pt-8' : ''} ${pulse ? 'animate-pulse' : ''}`}>
      <span data-value-verb="" className={inset ? 'text-caption font-semibold uppercase leading-tight tracking-tight' : 'text-caption tracking-wide'}>{m.verb}</span>
      <span data-value-amount="" className={`${inset ? 'text-[20px]' : 'text-[22px]'} leading-6 font-extrabold tabular-nums ${amt}`}>{text}</span>
      <span data-value-qualifier="" className="sr-only">{m.state === 'measured' ? '(measured)' : statusLabel(m.calculated)}</span>
      <span data-value-period="" className={`text-caption ${sub}`}>Per year</span>
      {editable && (
        <span className="absolute end-0.5 top-0.5">
          <button data-variant="secondary" type="button" data-value-edit="" aria-label="Edit value" title="Edit value" onClick={(e) => { e.stopPropagation(); setPanel(true); }} className={`ms-1 ${EDIT_BTN}`}>
            <Pencil size={14} aria-hidden className="me-1 bg-surface !text-text-primary" />Edit
          </button>
        </span>
      )}
      {panel && <ValueEditPanel yearly={yearly} text={text} onKeep={() => setPanel(false)} onRecalculate={() => { setPanel(false); onEdit(); }} onHistory={onHistory}
        onSave={onManual ? async (v) => { await onManual({ unit: m.unit, verb: m.verb, ...v }); setPanel(false); } : undefined} />}
      <span data-value-tag="" className={`mt-1 rounded-full border py-px text-caption font-bold max-w-full ${inset ? 'px-1 tracking-tight' : 'px-2 tracking-wide'} ${yearly?.manual ? 'truncate' : ''} ${tagCls}`} {...(phase ? { 'data-value-phase': '' } : {})} title={yearly?.manual?.reason}>{phase || (yearly?.manual ? `Set by ${yearly.manual.by}` : tag)}</span>
    </div>
  );
  // FX-38b (W16 D25), REQ-524: the pill is inside the box, so the note sits one gap under the box and never covers the pill or leaves the box.
  if (!check?.outside) return box;
  // REQ-511: in the row the pill sits inside the box, so the note goes one small gap below it and the row keeps the warning.
  if (inset) return <div className="flex flex-col items-center gap-3">{box}{note}</div>;
  return <div className="flex w-[8.5rem] shrink-0 flex-col items-center gap-3">{box}{note}</div>;
}

// REQ-754-c27: the deep value written at discovery. Formula, each input with its source, ramp, cost and the low/expected/high range show without Calculate.
const money = (n) => wholeText(n);
export function DeepValue({ deep, canCalculate = false, onCalculate }) {
  if (!deep?.formula) return null;
  return (
    <div data-deep-value="" className="mt-2 rounded-xl border border-border bg-bg-subtle p-3 text-caption text-text-secondary">
      <p className="font-semibold text-text-primary">{deep.formula}</p>
      <ul className="mt-1">{(deep.inputs || []).map((i) => <li key={i.name}>{i.name}: {money(i.value)} ({i.source === 'data' ? 'from the data' : 'assumption'}{i.basis ? `, ${i.basis}` : ''})</li>)}</ul>
      <p>Ramp: {(deep.ramp || []).map((r) => `${Math.round(r * 100)}%`).join(' / ')}. Cost per year: {money(deep.cost)}.</p>
      <p>Low {money(deep.low)} / expected {money(deep.expected)} / high {money(deep.high)} per year.</p>
      {canCalculate && onCalculate && <button data-variant="secondary" type="button" data-value-calculate-again="" onClick={(e) => { e.stopPropagation(); onCalculate(); }} className="mt-1 font-semibold underline">Calculate again</button>}
    </div>
  );
}
