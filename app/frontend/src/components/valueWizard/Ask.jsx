import { useEffect, useRef, useState } from 'react';
import { amountText, figureText, isBad, sliderRange, unitOf } from '../../lib/valueWizard.js';

// REQ-436: a slider and a number box of one width, synced both ways. A typed value above the range grows the slider.
const WIDTH = 'w-28';
const PLAUSIBLE_UPLIFT_PCT = 50;

export function Controls({ ask, value, onChange, onValidity, range, currency, row = false }) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => { setDraft((d) => (Number(d) === Number(value) && d !== '' ? d : String(value))); }, [value]);
  // REQ-450 (Amr: "change AFTER I leave it not while I move it"): while the pointer is held the thumb moves but nothing else follows; release commits the value.
  const [drag, setDrag] = useState(null);
  const held = useRef(false);
  const dragged = useRef(null);
  const release = () => {
    window.removeEventListener('pointerup', release, true); window.removeEventListener('pointercancel', release, true);
    held.current = false;
    const v = dragged.current; dragged.current = null; setDrag(null);
    if (v != null) type(String(v));
  };
  const press = () => { held.current = true; window.addEventListener('pointerup', release, true); window.addEventListener('pointercancel', release, true); };
  const slide = (text) => { if (held.current) { dragged.current = text; setDrag(Number(text)); } else type(text); };
  const r = range || sliderRange(ask.kind, ask.default, value);
  const bad = isBad(ask, draft);
  useEffect(() => { onValidity?.(bad); }, [bad]);
  const implausible = ask.kind === 'pct' && /uplift/.test(String(ask.id)) && Number(value) > PLAUSIBLE_UPLIFT_PCT;
  const type = (text) => {
    setDraft(text);
    if (!isBad(ask, text)) onChange(Number(text));
  };
  return (
    <div className={row ? 'flex flex-wrap items-center justify-end gap-x-2 gap-y-1' : 'flex flex-col items-end gap-0'}>
      {/* REQ-450/451: the number, with its unit, follows the slider on release (typing and keys at once). */}
      <span data-live-value="" data-unit="" aria-live="off" className="text-sm font-semibold tabular-nums text-text-primary">{bad ? 'Not set' : `${amountText(value)} ${unitOf(ask, currency)}`}</span>
      {implausible && <span data-plausibility="" role="note" className="max-w-[14rem] text-end text-sm text-warning-fg">{`${amountText(value)}% is far above what is usual. Check it before you rely on it.`}</span>}
      <input type="range" aria-label={`${ask.label} slider`} min={r.min} max={r.max} step={r.step} value={drag ?? (Number(value) || 0)}
        onPointerDown={press} onChange={(e) => slide(e.target.value)} className={`${WIDTH} m-0 accent-primary-solid`} />
      <input type="number" aria-label={ask.label} min={0} step="any" value={draft} aria-invalid={bad} onChange={(e) => type(e.target.value)}
        className={`${WIDTH} rounded-md border px-2 py-0.5 text-end text-sm tabular-nums ${bad ? 'border-error bg-error-bg' : 'border-border'}`} />
    </div>
  );
}

// One ask of a kind: its question and why on the left; a green figure from the data, or the slider and number box of an estimate.
export default function Ask({ ask, value, onChange, onValidity, dataValue, currency, compact = false }) {
  const fromData = ask.source === 'data';
  return (
    <div data-ask={ask.id} className={`grid items-center gap-x-3 gap-y-0.5 rounded-lg border border-border ${compact ? 'grid-cols-[1fr_auto] px-2.5 py-0.5' : 'grid-cols-[1fr_auto] px-3 py-2'}`}>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-text-primary">{ask.label}</p>
        <p className="text-sm text-text-secondary">{fromData ? `${ask.help ? `${ask.help} ` : ''}Read from your data.` : ask.why || ask.help}</p>
      </div>
      {fromData ? (
        <span data-from-data="" className="rounded-md border border-ok/30 bg-ok-bg px-2 py-1 text-sm font-semibold tabular-nums text-ok-fg">{figureText(ask.kind, dataValue, currency) || '...'}{ask.kind === 'money' ? '' : ` ${unitOf(ask, currency)}`}</span>
      ) : (
        <span data-estimate="" className="rounded-md"><Controls ask={ask} value={value} onChange={onChange} onValidity={onValidity} currency={currency} /></span>
      )}
    </div>
  );
}
