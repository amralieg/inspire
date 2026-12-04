import { useState } from 'react';
import { createPortal } from 'react-dom';
import { inputText } from './ValueHow';
import { moneyText } from './ValueBox';

// REQ-771: what the value Edit button opens: the current number, how it was calculated, and Keep / Let me add manually / Recalculate.
const stop = (e) => e.stopPropagation();
const BTN = 'rounded-lg border border-border px-3 py-1.5 text-sm font-semibold text-text-primary hover:bg-bg-subtle';
const FIELD = 'w-full rounded-md border border-border bg-surface px-2 py-1 text-sm';

export default function ValueEditPanel({ yearly, text, onKeep, onRecalculate, onSave }) {
  const [manual, setManual] = useState(false);
  const [f, setF] = useState({ amount: '', by: '', reason: '' });
  const [error, setError] = useState('');
  const unit = yearly?.total?.unit || yearly?.currency;
  const ok = Number.isFinite(Number(f.amount)) && f.amount.trim() !== '' && f.by.trim() && f.reason.trim();
  const save = async () => {
    try { await onSave({ amount: Number(f.amount), by: f.by.trim(), reason: f.reason.trim() }); } catch (err) { setError(err?.message || 'Inspire could not save this number.'); }
  };
  const field = (key, label, props = {}) => (
    <label className="block text-caption font-semibold text-text-secondary">{label}
      <input {...props} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} className={`${FIELD} mt-0.5 font-normal`} />
    </label>
  );
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={stop} onKeyDown={stop}>
      <div role="dialog" aria-label="Edit value" data-value-edit-panel="" className="w-[min(26rem,92vw)] space-y-3 rounded-xl border border-border bg-surface p-4 shadow-lg">
        <p className="text-sm text-text-secondary">Current number <span data-panel-amount="" className="ms-1 text-lg font-extrabold text-text-primary">{text}</span></p>
        <div>
          <p className="text-caption font-semibold text-text-primary">How did I calculate it</p>
          <div className="mt-1 space-y-1 text-caption text-text-secondary">
            {yearly?.manual ? <p>{`Set by ${yearly.manual.by}: ${yearly.manual.reason}`}</p>
              : Array.isArray(yearly?.parts) && yearly.parts.length ? yearly.parts.map((p) => (
                <p key={p.id}><span className="font-semibold text-text-primary">{`${p.label}: `}</span>{(p.inputs || []).map((i) => inputText(i, unit)).join(' × ')}{` = ${moneyText(unit, p.amount)}`}</p>
              )) : <p>Inspire&apos;s first estimate from your data; no inputs were saved.</p>}
          </div>
        </div>
        {manual && (
          <div className="space-y-2">
            {field('amount', 'Number', { type: 'number', min: 0 })}
            {field('by', 'By whom', { type: 'text' })}
            {field('reason', 'Reason', { type: 'text' })}
            {error && <p role="alert" className="text-caption text-danger-fg">{error}</p>}
          </div>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          {manual ? <button type="button" disabled={!ok} onClick={save} className={`${BTN} disabled:opacity-50`}>Save</button> : (
            <>
              <button type="button" onClick={onKeep} className={BTN}>Keep this number</button>
              {onSave && <button type="button" onClick={() => setManual(true)} className={BTN}>Let me add manually</button>}
              <button type="button" onClick={onRecalculate} className={BTN}>Recalculate</button>
            </>
          )}
        </div>
      </div>
    </div>, document.body);
}
