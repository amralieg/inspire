// REQ-495: the Low/Medium/High confidence the user chose, drawn as three steps that light up to the chosen level.
import { CONFIDENCE_LEVELS as LEVELS, confidenceLevelOf } from '../../lib/valueWizard.js';
const TONE = { low: 'bg-error', medium: 'bg-warning', high: 'bg-ok' };
export default function ConfidenceMeter({ level }) {
  const at = LEVELS.indexOf(confidenceLevelOf(level));
  if (at < 0) return null;
  const name = LEVELS[at];
  return (
    <span data-confidence-visual="" data-confidence-level={name} className="ms-4 inline-flex items-center gap-2">
      <span className="inline-flex gap-0.5" aria-hidden="true">
        {LEVELS.map((l, i) => <i key={l} data-confidence-step={l} {...(i <= at ? { 'data-on': '' } : {})} className={`inline-block h-2.5 w-5 rounded-sm ${i <= at ? TONE[name] : 'bg-bg-subtle'}`} />)}
      </span>
      <span className="font-semibold capitalize">{name} confidence</span>
    </span>
  );
}
