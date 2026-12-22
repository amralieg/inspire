import { useId, useState } from 'react';
import { Icon } from './icons.jsx';
import { VALUE_DISCLAIMER, VALUE_DISCLAIMER_POINTS } from './valueDisclaimer.js';

// REQ-594m: the info icon beside a headline value, the three disclaimers (valueDisclaimer.json). A button, so the keyboard reaches it; the text is its
// description, so a screen reader reads it; hover, focus or a click shows it.
export default function ValueInfo() {
  const id = useId();
  const [pinned, setPinned] = useState(false);
  const [hot, setHot] = useState(false);
  const shown = pinned || hot;
  return (
    <span className="value-info" data-value-info="" onMouseEnter={() => setHot(true)} onMouseLeave={() => setHot(false)}>
      <button type="button" aria-label="About this value" aria-describedby={id} aria-expanded={shown} onClick={() => setPinned(!pinned)}
        onFocus={() => setHot(true)} onBlur={() => setHot(false)} onKeyDown={(e) => { if (e.key === 'Escape') { setPinned(false); setHot(false); } }}>
        <Icon name="info" size={13} />
      </button>
      <span id={id} role="tooltip" hidden={!shown} className="value-info-text" data-value-info-text="">
        <ol>{VALUE_DISCLAIMER_POINTS.map((t) => <li key={t}>{t}</li>)}</ol>
      </span>
    </span>
  );
}

export function ValueFooter() {
  return <p className="value-footer" data-value-footer="" role="note"><Icon name="warning" size={13} className="value-warn" /> {VALUE_DISCLAIMER}</p>;
}
