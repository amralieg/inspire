import { useState } from 'react';
import { ChevronDown, ChevronUp, Info } from 'lucide-react';
import { moneyText } from './ValueBox';
import { wholeText } from '../lib/targetKpi.js';
import { adjustmentText, adjustmentScope } from '../lib/valueStory.js';

// REQ-438: "How we got this number": each part of the value as its inputs joined by ×, green for data and amber for an estimate.
const stop = (e) => e.stopPropagation();
const num = wholeText;
// REQ-768: a figure above 0 never reads "0": under 1 it keeps up to 2 decimals (0.25 h, 0.4%); hours keep their fraction (1.5 h, not 2 h).
const fine = (v) => String(Number(v.toFixed(2)));
export const plainText = (v) => (v !== 0 && Math.round(Math.abs(v)) === 0 ? fine(v) : num(v));
export const hoursText = (v) => (Number.isInteger(v) ? num(v) : fine(v));

export function inputText(i, unit) {
  const v = Number(i.value);
  const body = i.kind === 'money' ? moneyText(unit, v) : i.kind === 'pct' ? `${plainText(v)}%` : i.kind === 'hours' ? `${hoursText(v)} h` : plainText(v);
  return `${body} ${i.label || ''}${i.basis ? ` (${i.basis})` : ''}`.trim();
}

const CHIP = { data: 'border-success/40 bg-success-bg text-success-fg', estimate: 'border-warning/40 bg-warning-bg text-warning-fg', answer: 'border-border bg-surface text-text-primary' };

export default function ValueHow({ yearly, onOpen }) {
  const [open, setOpen] = useState(false);
  if (!Array.isArray(yearly?.parts) || !yearly.parts.length) return null;
  const unit = yearly.total?.unit || yearly.currency;
  const g = yearly.groups;
  const who = yearly.calculated
    ? `reviewed and accepted by ${yearly.saved_by || 'a person'}${yearly.saved_at ? ` at ${new Date(yearly.saved_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}${yearly.version ? ` (version ${yearly.version})` : ''}`
    : "go/inspire's first estimate; nobody has checked the numbers yet";
  return (
    <div className="mt-1.5" onClick={stop} onKeyDown={stop}>
      <button data-variant="secondary" type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="text-caption font-semibold text-db-red-fg hover:underline underline-offset-2">
        <Info size={14} className="me-1 inline align-[-2px]" aria-hidden="true" />How we got this number{open ? <ChevronUp size={14} className="ms-1 inline align-[-2px]" aria-hidden="true" /> : <ChevronDown size={14} className="ms-1 inline align-[-2px]" aria-hidden="true" />}
      </button>
      {open && (
        <div data-value-how="" className="mt-1.5 space-y-1.5 rounded-lg border border-border bg-bg-subtle px-3 py-2 text-caption text-text-secondary">
          {yearly.parts.map((p) => (
            <div key={p.id} data-how-part={p.id} className="flex flex-wrap items-center gap-1">
              <span className="font-semibold text-text-primary">{p.label}:</span>
              {(p.inputs || []).map((i, k) => (
                <span key={i.id || k} className="inline-flex items-center gap-1">
                  {k > 0 && <span aria-hidden="true">×</span>}
                  <span data-chip={i.source === 'data' ? 'data' : 'estimate'} title={i.source === 'data' ? 'Read from your data' : 'An estimate'}
                    className={`rounded-full border px-2 py-px ${CHIP[i.source === 'data' ? 'data' : 'estimate']}`}>{inputText(i, unit)}</span>
                </span>
              ))}
              <span className="font-semibold text-text-primary">{`= ${moneyText(unit, p.amount)}`}</span>
            </div>
          ))}
          {!yearly.manual && Array.isArray(yearly.adjustments) && yearly.adjustments.map((a) => (
            <div key={a.id} data-how-adjustment={a.id} className="flex flex-wrap items-center gap-1">
              <span className="font-semibold text-text-primary">{`${a.name}:`}</span>
              <span data-chip="answer" title="Your answer" className={`rounded-full border px-2 py-px ${CHIP.answer}`}>{`${adjustmentText(a, unit)} on ${adjustmentScope(a, yearly.parts)}`}</span>
              <span className="font-semibold text-text-primary">{`= ${Number(a.amount) < 0 ? '\u2212' : '+'}${moneyText(unit, Math.abs(Number(a.amount)))}`}</span>
            </div>
          ))}
          <p>
            {`Counted per ${yearly.case_noun || 'record'}${g?.grouping_label ? `, ${String(g.grouping_label).toLowerCase()}` : ''}`}
            {g ? ` · ${g.covered} of ${g.of} groups covered` : ''}
            {yearly.attribution_pct != null ? ` · ${yearly.attribution_pct}% credited to this use case` : ''}
            {` · ${who}.`}
          </p>
          <p className="flex flex-wrap items-center gap-x-2">
            {onOpen && <button data-variant="secondary" type="button" onClick={onOpen} className="font-semibold text-db-red-fg hover:underline underline-offset-2">Open the full calculation</button>}
          </p>
        </div>
      )}
    </div>
  );
}
