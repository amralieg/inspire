import { useState } from 'react';
import { PlainMessage } from '../TechnicalDetails';
import { countText, likelyLineOf, explainerOf, moneyText, partOf, rangesAsMoney, recordsOf, totalText } from '../../lib/valueWizard.js';
import Ask from './Ask.jsx';
import StepQuestion from './StepQuestion.jsx';
import FormulaLine from './FormulaLine.jsx';
import ValueCharts from './ValueCharts.jsx';
import { Receipt, Shield, Sparkles, Timer, TrendingUp, Users } from 'lucide-react';
// RC7W-W4-13: icons live here, not in lib/valueWizard.js, which the backend also loads (valueTotals.js) and which must not import React icons.
const DRIVER_ICONS = { risk_avoided: Shield, time_saved: Timer, revenue_uplift: TrendingUp, cost_cut: Receipt, productivity: Users };

const opTexts = { '=': 'is', '!=': 'is not', '>': 'is above', '>=': 'is at least', '<': 'is below', '<=': 'is at most', is_not_null: 'is filled' };
const filterText = (f) => (f?.column ? ` where ${f.column} ${opTexts[f.op] || f.op}${f.op === 'is_not_null' ? '' : ` ${f.value}`}` : '');
const dataValueOf = (yearly, driverId, ask) => (yearly ? partOf(yearly, driverId)?.inputs?.find((i) => i.id === ask.id)?.value : undefined);

// REQ-436 step 2: what the use case works on and how value is built. REQ-473: the value is over all records, so there is no grouping choice.
export function StepData({ plan, answers }) {
  return (
    <div data-wizard-page="data" className="space-y-3">
      <div className="rounded-lg border border-border bg-bg-subtle px-3 py-2 text-sm text-text-primary">
        <p data-case-noun=""><b>What is a "{plan.case_noun}"?</b> Each row in <code>{plan.table}</code>{filterText(plan.case_filter)} is one {plan.case_noun}. Every value here is counted per {plan.case_noun}, so the numbers come from your data where they can.</p>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="rounded-lg border border-ok/30 bg-ok-bg px-4 py-2">
          <p className="text-sm font-semibold uppercase tracking-wide text-ok-fg">From your data</p>
          <p data-records-per-year="" className="text-2xl font-extrabold tabular-nums text-ok-fg">{recordsOf(plan, answers) === null ? 'Not set' : countText(recordsOf(plan, answers))} <span className="text-sm font-normal">{plan.case_noun}s a year</span></p>
        </div>
      </div>
      <div aria-label="How value is built" className="flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full border border-ok/30 bg-ok-bg px-2.5 py-0.5 text-ok-fg">{plan.case_noun}s a year (your data)</span>
        <span aria-hidden="true">x</span>
        <span className="rounded-full border border-ok/30 bg-ok-bg px-2.5 py-0.5 text-ok-fg">what each is worth (your data)</span>
        <span aria-hidden="true">x</span>
        <span className="rounded-full border border-warning/40 bg-warning-bg px-2.5 py-0.5 text-warning-fg">your estimate for what changes</span>
        <span aria-hidden="true">=</span>
        <span className="rounded-full border border-border px-2.5 py-0.5 font-semibold text-text-primary">value per year</span>
      </div>
    </div>
  );
}

// REQ-472 (d): step 1, every kind of value with an Include box, then (REQ-474) the AI's likely value. FX-97: the economic trend lives on its own step.
export function StepKinds({ plan, answers, onToggle }) {
  const likely = likelyLineOf(plan.likely_value, answers.attribution_pct);
  return (
    <div data-wizard-page="kinds" className="space-y-2">
      <StepQuestion question="How does this make or save money?" explainer="Tick each way it makes or saves money." example="it cuts costs." />
      {likely && <p data-likely-value="" className="text-sm font-semibold text-text-primary">{likely}</p>}
      <div className="grid grid-cols-2 gap-2">
        {plan.drivers.map((d) => {
          const on = Boolean(answers.drivers[d.id]?.on);
          return (
            <label key={d.id} className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-start ${on ? 'border-primary-solid ring-1 ring-primary-solid' : 'border-border hover:bg-bg-subtle'}`}>
              <input type="checkbox" aria-label={`Include ${d.label}`} data-driver-id={d.id} checked={on} onChange={() => onToggle(d.id)} className="mt-1" />
              <span aria-hidden="true" className="text-xl leading-none">{(() => { const I = DRIVER_ICONS[d.id] || Sparkles; return <I size={20} />; })()}</span>
              <span className="min-w-0 flex-1"><b className="block text-sm text-text-primary">{d.label}</b><span className="block text-sm text-text-secondary">{rangesAsMoney(d.why, answers.currency)}</span>
                <span className="mt-0.5 block text-sm font-semibold uppercase tracking-wide text-text-secondary">{d.verb}</span></span>
              <span className="shrink-0 text-sm font-semibold text-text-secondary">Include</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

// Steps 3: one kind, its asks, its amount and the running total.
export function StepKind({ useCase, plan, driver, kindAt, kindOf, answers, yearly, onInput, status, error }) {
  const stale = status === 'error';
  const part = stale ? null : partOf(yearly, driver.id);
  const unit = yearly?.total?.unit;
  const liveTotal = stale ? 'Not set' : totalText(yearly) || '...';
  // RC7W-W4-04: the running total holds its value while a slider is moving and updates on release (pointer up, key up, blur).
  const [held, setHeld] = useState(null);
  const release = () => setHeld(null);
  return (
    <div data-wizard-page={`driver:${driver.id}`} onInput={() => setHeld((h) => h ?? liveTotal)} onPointerUpCapture={release} onKeyUpCapture={release} onBlurCapture={release} className="flex-1 space-y-2 lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:grid-rows-[auto_auto_1fr] lg:gap-x-3 lg:space-y-0">
      {/* FX-106: the title row sits over the formula and charts, in the column beside the inputs, so the page fits the body with every input listed. */}
      <div className="lg:col-span-2">
        <StepQuestion question={`How big is ${driver.label.toLowerCase()} for one ${plan.case_noun}?`} explainer={explainerOf(driver, answers.currency)} example="a quarter saved: 25%." />
      </div>
<<<<<<< HEAD
      <div className="flex min-w-0 items-center gap-3 lg:col-span-2">
        <span aria-hidden="true" className="text-xl">{(() => { const I = DRIVER_ICONS[driver.id]; return I && <I size={24} />; })()}</span>
        <div className="flex min-w-0 flex-1 items-baseline gap-x-3"><h2 data-kind-title="" title={driver.label} className="min-w-0 flex-1 break-words text-2xl font-bold text-text-primary">{driver.label}</h2><p data-kind-count="" className="shrink-0 whitespace-nowrap text-sm text-text-secondary">{`Kind ${kindAt} of ${kindOf}`}</p></div>
      </div>
      <div className="min-w-0 space-y-1.5 lg:col-start-2 lg:row-start-3">
      <div className="flex flex-wrap items-center justify-end gap-3">
=======
      <div className="min-w-0 space-y-1.5 lg:col-start-2 lg:row-start-2">
      <div className="flex flex-wrap items-center gap-3">
        <span aria-hidden="true" className="text-xl">{DRIVER_ICONS[driver.id] || ''}</span>
        <div className="flex min-w-0 flex-1 basis-[calc(100%-2.5rem)] flex-wrap items-baseline gap-x-3"><h2 data-kind-title="" title={driver.label} className="min-w-0 break-words text-2xl font-bold text-text-primary">{driver.label}</h2><p data-kind-count="" className="shrink-0 whitespace-nowrap text-sm text-text-secondary">{`Kind ${kindAt} of ${kindOf}`}</p></div>
>>>>>>> bc55276a1d (app: value dialog driver title row wraps its amount boxes under the title so 1440x900 fits; stale wizard step tests follow implement#2 A1 (REQ-328))
        <div className="rounded-lg border border-border px-3 py-0.5 text-end"><p data-kind-amount="" className="text-lg font-extrabold tabular-nums text-text-primary">{part ? moneyText(unit, part.amount) : stale ? 'Not set' : '...'}{part && <span className="text-sm font-normal text-text-secondary"> per year</span>}</p></div>
        <div className="flex items-baseline gap-2 rounded-lg border border-border bg-bg-subtle px-3 py-0.5 text-end"><p className="text-sm uppercase tracking-wide text-text-secondary">Running total</p><p data-run-total="" className="text-lg font-extrabold tabular-nums text-text-primary">{stale ? liveTotal : held ?? liveTotal}{!stale && yearly?.total && <span className="text-sm font-normal text-text-secondary"> per year</span>}</p></div>
      </div>
      {status === 'error' && <PlainMessage text={error} role="alert" dir="auto" className="rounded-md border border-error/30 bg-error-bg px-3 py-1.5 text-sm text-error-fg" />}
      <div className="min-w-0 space-y-1.5">
        <ValueCharts useCase={useCase} plan={plan} answers={answers} yearly={stale ? null : yearly} range={plan?.review?.anchor} wide={2} />
      </div>
      </div>
      <div className="min-w-0 space-y-2 lg:col-start-1 lg:row-start-3 lg:flex lg:flex-col lg:justify-between">
      <div className="grid grid-cols-1 gap-1 lg:flex-1 lg:content-evenly">
        {driver.asks.map((a) => (
          <Ask key={a.id} ask={a} compact value={answers.drivers[driver.id]?.inputs[a.id]} dataValue={dataValueOf(yearly, driver.id, a)} currency={answers.currency || yearly?.currency}
            onChange={(v) => onInput(driver.id, a.id, v)} />
        ))}
      </div>
        <FormulaLine driver={driver} answers={answers} yearly={yearly} status={status} />
      </div>
    </div>
  );
}
