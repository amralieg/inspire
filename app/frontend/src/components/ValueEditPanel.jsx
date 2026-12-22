import { useState } from 'react';
import SaveButton from './SaveButton';
import ValueHistory from './ValueHistory';
import ModalDialog from './ModalDialog';
import { labelOf as currencyLabel } from './CurrencySelect.jsx';
import { DEFAULT_CURRENCY } from '../lib/moneyDefaults.js';
import { inputText } from './ValueHow';
import { moneyText } from './ValueBox';
import { PlainMessage } from './TechnicalDetails';
import { manualProblem } from '../lib/valueWizard.js';
import { adjustmentText, adjustmentScope } from '../lib/valueStory.js';

// REQ-771: what the value Edit button opens: the current number, how it was calculated, and Keep / Let me add manually / Recalculate.
const stop = (e) => e.stopPropagation();
const BTN = 'rounded-lg border border-border px-3 py-1.5 text-sm font-semibold text-text-primary hover:bg-bg-subtle';
const FIELD = 'w-full rounded-md border border-border bg-surface px-2 py-1 text-sm';

export default function ValueEditPanel({ yearly, text, onKeep, onRecalculate, onSave, onHistory }) {
  const [manual, setManual] = useState(false);
  const [f, setF] = useState({ amount: '', by: '', reason: '' });
  const [error, setError] = useState('');
  const [history, setHistory] = useState(null);
  const [busy, setBusy] = useState(false); // REQ-099: Save shows a spinner and Saving… until the server answers, and cannot be pressed twice
  const unit = yearly?.total?.unit || yearly?.currency;
  const cur = unit || DEFAULT_CURRENCY; // REQ-789: the run's currency, a label only
  const adj = !yearly?.manual && Array.isArray(yearly?.adjustments) ? yearly.adjustments : [];
  const missing = manualProblem(f);
  const ok = !missing;
  const save = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try { await onSave({ amount: Number(f.amount), by: f.by.trim(), reason: f.reason.trim(), unit: cur }); } catch (err) { setError(err?.message || 'go/inspire could not save this number.'); }
    setBusy(false);
  };
  const field = (key, label, props = {}) => (
    <label className="block text-caption font-semibold text-text-secondary">{label}
      <input dir="auto" {...props} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} className={`${FIELD} mt-0.5 font-normal`} />
    </label>
  );
  return (
    <ModalDialog titleId="value-edit-title" title="Edit value" onClose={onKeep} widthClass="max-w-[26rem]" overlayAttrs={{ onClick: stop }} dialogAttrs={{ 'data-value-edit-panel': '' }}>
      <div className="space-y-3">
        <p className="text-sm text-text-secondary">Current number <span data-panel-amount="" className="ms-1 text-lg font-extrabold text-text-primary">{text}</span></p>
        <div>
          <p className="text-caption font-semibold text-text-primary">How we got this number</p>
          <div className="mt-1 space-y-1 text-caption text-text-secondary">
            {yearly?.manual ? <p>{`Set by ${yearly.manual.by}: ${yearly.manual.reason}`}</p>
              : Array.isArray(yearly?.parts) && yearly.parts.length ? yearly.parts.map((p) => (
                <p key={p.id}><span className="font-semibold text-text-primary">{`${p.label}: `}</span>{(p.inputs || []).map((i, k) => <span key={`${i.label}-${k}`} data-input-source={i.source === 'data' ? 'data' : 'estimate'}>{k > 0 && ' × '}{inputText(i, unit)}<span className="ms-1 rounded-full border border-border px-1.5 py-px">{i.source === 'data' ? 'from your data' : 'your estimate'}</span></span>)}{` = ${moneyText(unit, p.amount)}`}</p>
              )) : <p>go/inspire&apos;s first estimate from your data; no inputs were saved.</p>}
            {!yearly?.manual && Number(yearly?.attribution_pct) < 100 && Array.isArray(yearly?.parts) && yearly.parts.length > 0 && <p data-panel-share="">{`${yearly.attribution_pct}% Share of this value the use case earns = ${moneyText(unit, yearly.before_adjustments ?? yearly.total?.amount)}`}</p>}
            {adj.length > 0 && <p>{`plus ${adj.length} adjustment${adj.length === 1 ? '' : 's'} you added`}</p>}
            {adj.map((a) => (
              <p key={a.id} data-panel-adjustment={a.id}>
                <span className="font-semibold text-text-primary">{`Your adjustment: ${a.name}${a.why ? ` · ${a.why}` : ''}  `}</span>{`${adjustmentText(a, unit)} on ${adjustmentScope(a, yearly.parts)} `}
                <span className="rounded-full border border-border px-2 py-px">your answer</span>
              </p>
            ))}
            {adj.length > 0 && typeof yearly.before_adjustments === 'number' && <p data-panel-before="">{`Before your adjustments ${moneyText(unit, yearly.before_adjustments)} → after ${text}`}</p>}
          </div>
        </div>
        {history && <ValueHistory history={history} />}
        {manual && (
          <div className="space-y-2">
            {field('amount', 'Number', { type: 'number', min: 0 })}
            <p data-run-currency="" className="text-caption font-semibold text-text-secondary">Currency: {currencyLabel(cur)}</p>
            {field('by', 'By whom', { type: 'text' })}
            {field('reason', 'Reason', { type: 'text' })}
            {error && <PlainMessage text={error} role="alert" className="text-caption text-danger-fg" />}
          </div>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          {manual ? <SaveButton busy={busy} disabled={!ok} why={missing} onClick={save} className={`${BTN} inline-flex items-center gap-1.5 disabled:opacity-50`}>Save</SaveButton> : (
            <>
              <button data-variant="secondary" type="button" onClick={onKeep} className={BTN}>Keep this number</button>
              {onSave && <button data-variant="secondary" type="button" onClick={() => setManual(true)} className={BTN}>Let me add manually</button>}
              {onHistory && <button data-variant="secondary" type="button" onClick={() => onHistory().then(setHistory, () => setHistory([]))} className={BTN}>History</button>}
              <button data-variant="secondary" type="button" onClick={onRecalculate} className={BTN}>Recalculate</button>
            </>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
