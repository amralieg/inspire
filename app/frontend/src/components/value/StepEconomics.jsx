import { useState } from 'react';
import { ATTRIBUTION } from '../../lib/valueDrivers.js';
import { moneyText, unitOf } from '../../lib/valueWizard.js';
import ProjectionChart, { paybackText } from './ProjectionChart.jsx';
import { DEFAULT_RAMP } from '../../lib/valueStory.js';
import { Controls } from '../valueWizard/Ask.jsx';

const SHARE = { id: ATTRIBUTION.id, label: 'Share caused by this use case', kind: 'pct', default: ATTRIBUTION.default };
const LEVELS = [['low', 'Low'], ['medium', 'Medium'], ['high', 'High']];
const INPUT = 'w-28 rounded-md border border-border px-2 py-1 text-end text-sm tabular-nums';
export { paybackText };

// A cost box keeps its own typing; an empty box takes the cost away. economics is the answers.economics object, sent whole to onEconomics.
function CostBox({ id, label, value, currency, onChange }) {
  const [draft, setDraft] = useState(value ? String(value) : '');
  return (
    <label className="flex items-center justify-between gap-3 text-sm font-semibold text-text-primary">
      {label}
      <input type="number" min={0} step="any" aria-label={label} value={draft} className={INPUT}
        onChange={(e) => { setDraft(e.target.value); onChange(e.target.value === '' || Number(e.target.value) < 0 ? null : Number(e.target.value)); }} />
      <span data-param-unit="" className="shrink-0 text-sm font-normal text-text-secondary">{unitOf({ kind: 'money', id }, currency)}</span>
    </label>
  );
}

// REQ-507 L6, pages economics:ramp and economics:cost. The amounts come from the server's yearly.projection (projection prop).
export default function StepEconomics({ page, answers, currency, projection, onEconomics, onCredit, onConfidence, bare }) {
  const economics = answers.economics || {};
  const ramp = economics.ramp_pct || DEFAULT_RAMP;
  const set = (patch) => {
    const next = { ...economics, ramp_pct: ramp, ...patch };
    for (const k of ['build_cost', 'run_cost_per_year']) if (next[k] == null) delete next[k];
    onEconomics(next);
  };
  const creditBox = (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-bg-subtle px-4 py-1">
      <p className="text-sm font-semibold text-text-primary">{SHARE.label}</p>
      <Controls row ask={SHARE} value={answers.attribution_pct ?? SHARE.default} onChange={onCredit} currency={currency} />
    </div>
  );
  const confidenceBox = (
    <div role="radiogroup" aria-label="How confident are you in this value?" className="flex flex-wrap items-center gap-4">
      <span className="text-sm font-semibold text-text-primary">How confident are you in this value?</span>
      {LEVELS.map(([id, label]) => (
        <label key={id} className="flex cursor-pointer items-center gap-1.5 text-sm text-text-primary">
          <input type="radio" name="value-confidence" checked={answers.confidence === id} onChange={() => onConfidence(id)} />{label}
        </label>
      ))}
    </div>
  );
  if (page === 'credit') return creditBox;
  if (page === 'confidence') return confidenceBox;
  if (page === 'ramp') {
    return (
      <div data-wizard-page="economics:ramp" className="space-y-3">
        <p className="text-sm text-text-secondary">Share of the value you win each year.</p>
        <div data-ramp-years="" className="grid w-full grid-cols-3 gap-2">
          {ramp.map((r, i) => (
            <label key={i} className="flex min-w-0 flex-col gap-1 text-sm font-semibold text-text-primary">
              Year {i + 1} share captured (%)
              <input type="number" min={0} max={100} step="any" aria-label={`Year ${i + 1} share captured (%)`} value={r} className={`${INPUT} w-full`}
                onChange={(e) => set({ ramp_pct: ramp.map((v, j) => (j === i ? (e.target.value === '' ? 0 : Math.min(100, Math.max(0, Number(e.target.value)))) : v)) })} />
              <span data-param-unit="" className="shrink-0 text-sm font-normal text-text-secondary">%</span>
            </label>
          ))}
        </div>
        <ProjectionChart projection={projection} economics={economics} currency={currency} showPayback={false} />
        {!bare && creditBox}
      </div>
    );
  }
  const gross = !projection || projection.gross_only;
  return (
    <div data-wizard-page="economics:cost" className="space-y-3">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(16rem,1fr))] gap-x-6 gap-y-1.5">
        <CostBox id="build_cost" currency={currency} label="Build cost (one-off)" value={economics.build_cost} onChange={(v) => set({ build_cost: v })} />
        <CostBox id="run_cost_per_year" currency={currency} label="Run cost per year" value={economics.run_cost_per_year} onChange={(v) => set({ run_cost_per_year: v })} />
      </div>
      {projection && (gross ? (
        <p data-gross-3y="" className="rounded-lg border border-border px-3 py-2 text-sm text-text-primary">
          Gross value over 3 years: <span className="font-semibold">{moneyText(currency, projection.gross_3y)}</span>. Add a cost to see your profit.
        </p>
      ) : (
        <>
          <ProjectionChart projection={projection} economics={economics} currency={currency} />
          <dl className="grid grid-cols-1 gap-2">
            <div className="rounded-lg border border-border px-3 py-2"><dt className="text-sm text-text-secondary">Profit over 3 years</dt>
              <dd data-net-3y="" className="text-lg font-extrabold tabular-nums">{moneyText(currency, projection.net_3y)}</dd></div>
          </dl>
        </>
      ))}
      {!bare && confidenceBox}
    </div>
  );
}
