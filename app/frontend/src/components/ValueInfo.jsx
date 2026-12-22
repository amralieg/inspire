import { useId, useState } from 'react';
import { Info } from 'lucide-react';
import { VALUE_DISCLAIMER_POINTS } from '../lib/valueLabels';

// REQ-594m: the info icon beside every headline value. One component, one text (backend/lib/valueDisclaimer.json): the three disclaimers.
// A button, so the keyboard reaches it; the text is its description, so a screen reader reads it; hover, focus or a click shows it.
// REQ-616: a pointer-events-none wrapper holding a value info button adds this class so the button still takes the click.
export const VALUE_INFO_CLICKABLE = '[&_[data-value-info]]:pointer-events-auto';

export default function ValueInfo({ className = '' }) {
  const id = useId();
  const [pinned, setPinned] = useState(false);
  const [hot, setHot] = useState(false);
  const shown = pinned || hot;
  return (
    <span data-value-info="" className={`relative ms-1 inline-flex align-middle ${className}`} onMouseEnter={() => setHot(true)} onMouseLeave={() => setHot(false)}>
      <button data-variant="secondary" type="button" aria-label="About this value" aria-describedby={id} aria-expanded={shown} onClick={(e) => { e.stopPropagation(); setPinned(!pinned); }} onFocus={() => setHot(true)}
        onBlur={() => setHot(false)} onKeyDown={(e) => { if (e.key === 'Escape') { setPinned(false); setHot(false); } }}
        className="inline-flex min-h-6 min-w-6 items-center justify-center rounded text-text-secondary hover:text-text-primary focus-visible:outline focus-visible:outline-2">
        <Info size={14} aria-hidden="true" />
      </button>
      <span id={id} role="tooltip" hidden={!shown} data-value-info-text="" className="absolute start-0 top-full z-50 mt-1 w-72 whitespace-normal rounded-md border border-border bg-surface p-2 text-start text-caption font-normal normal-case leading-snug text-text-primary shadow-lg">
        <ol className="list-decimal ps-4">{VALUE_DISCLAIMER_POINTS.map((t) => <li key={t}>{t}</li>)}</ol>
      </span>
    </span>
  );
}
