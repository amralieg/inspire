import StepQuestion from './StepQuestion.jsx';
import ValueCharts, { DataShare } from './ValueCharts.jsx';
import ConfidenceMeter from './ConfidenceMeter.jsx';
import TermsHeading from '../value/TermsHeading';
import { driversOn, figureText, kindLabel, moneyText, partOf, totalText } from '../../lib/valueWizard.js';
import { VALUE_DISCLAIMER, statusLabel } from '../../lib/valueLabels';

// REQ-544, step 5: the terms, a read-only line per ticked kind with the total, the Accept tick and "Accept and save" (the one PUT). After the
// save the same page shows the total and its status, and the children (range note, history with undo). Numbers are edited on the earlier steps.
export default function StepSave({ useCase, plan, answers, yearly, calculated, saved = false, accepted, onAccepted, include, onInclude, onToggleKind, children }) {
  const unit = yearly?.total?.unit;
  return (
    <div data-wizard-page={saved ? 'save' : 'terms'} className="flex flex-1 flex-col space-y-1.5">
      <StepQuestion question="Accept this as a first estimate?" explainer="You can change it later." example="accept now, adjust later." />
      <div data-save-total="" className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-bg-subtle px-4 py-1">
        <div className="flex items-baseline gap-2"><p className="text-sm font-semibold uppercase tracking-wide text-text-secondary">{yearly?.verb || 'Value'}</p>
          <p className="text-2xl font-extrabold tabular-nums text-text-primary">{totalText(yearly) || '...'}</p></div>
        <p className="text-sm text-text-secondary">Per year<br /><span className={`text-sm font-semibold ${calculated ? 'text-ok-fg' : 'text-warning-fg'}`}>{statusLabel(calculated)}</span></p>
        <DataShare plan={plan} answers={answers} yearly={yearly} className="ms-auto" />
      </div>
      <ValueCharts useCase={useCase} plan={plan} answers={answers} yearly={yearly} range={plan?.review?.anchor} wide showShare={false} />
      <div data-accept-summary="" className="rounded-lg border border-border px-3 py-1 text-sm leading-[1.15] text-text-primary">
        <p className="sr-only">Every kind in this value</p>
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-x-4 gap-y-0">
          {(onToggleKind && !saved ? plan.drivers : driversOn(plan, answers)).map((d) => {
            const on = Boolean(answers.drivers[d.id]?.on);
            const part = on ? partOf(yearly, d.id) : null;
            const how = (part?.inputs || []).map((i) => `${i.label} ${figureText(i.kind, i.value, answers.currency || yearly?.currency)}`).join('; ');
            const onlyOne = on && driversOn(plan, answers).length === 1;
            return (
              <li key={d.id} data-kind-amount-row={d.id} title={how || undefined} className={on ? '' : 'text-text-tertiary'}>
                {onToggleKind && !saved && <input type="checkbox" data-kind-include={d.id} aria-label={`Include ${d.label}`} checked={on} disabled={onlyOne} onChange={() => onToggleKind(d.id)} className="me-1 h-4 w-4 align-middle" />}
                <span className="font-semibold">{kindLabel(d)}</span>: {!on ? 'left out' : part ? `${moneyText(unit, part.amount)} a year` : '...'}
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <p>Share caused by this use case: <span className="font-semibold">{Number(answers.attribution_pct ?? 100)}%</span>
            <ConfidenceMeter level={answers.confidence} /></p>
          <p className="font-semibold">{yearly?.verb || 'Value'} per year: {totalText(yearly) || '...'} ({statusLabel(calculated)})</p>
        </div>
      </div>
      <div data-accept-terms="" className="flex flex-1 flex-col justify-center rounded-lg border-2 border-warning bg-warning-bg px-3 py-1">
        <TermsHeading />
        <p data-value-disclaimer="" role="note" className="text-sm leading-snug text-text-primary">{VALUE_DISCLAIMER}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-text-primary">
            <input type="checkbox" data-value-accept="" checked={saved || accepted} disabled={saved} onChange={(e) => onAccepted(e.target.checked)} className="h-4 w-4" />
            I have read and accept these terms
          </label>
          {!saved && (
            <>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-text-primary">
                <input type="checkbox" checked={include} onChange={(e) => onInclude(e.target.checked)} className="h-4 w-4" />
                Include this story in generated docs
              </label>
              {!accepted && <p id="story-tick-hint" className="ms-auto text-sm text-text-secondary">Tick accept to proceed</p>}
            </>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}
