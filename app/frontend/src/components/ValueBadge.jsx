import { plural } from '../lib/plural';
import { valueChips } from '../lib/valueLedger';

const isCount = (entry) => entry?.kind === 'count';
const amountsOf = (entries) => (Array.isArray(entries) ? entries : []).filter((entry) => !isCount(entry));
const countsOf = (entries) => (Array.isArray(entries) ? entries : []).filter(isCount);

export default function ValueBadge({ atStake, saved, measured = true, estimate = null, mvps = null, className = '' }) {
  const fromEstimate = !measured && amountsOf(estimate).length > 0;
  if (!measured && !fromEstimate) {
    return <p data-value-state="not-measured" className={`text-xs leading-snug text-text-secondary ${className}`}>Not measured yet</p>;
  }
  const stake = valueChips(amountsOf(fromEstimate ? estimate : atStake), Infinity).shown;
  const saves = valueChips(amountsOf(saved), Infinity).shown;
  const counts = [...valueChips(countsOf(atStake), Infinity).shown, ...valueChips(countsOf(saved), Infinity).shown].map((chip) => chip.text);
  const meta = [...(mvps != null ? [`from ${plural(mvps, 'MVP')}`] : []), ...counts].join(' · ');
  const secondary = [
    ...stake.slice(1).map((chip) => ({ ...chip, side: 'at stake' })),
    ...saves.slice(1).map((chip) => ({ ...chip, side: 'saved' })),
  ];
  const headStake = stake[0];
  const headSaved = saves[0];
  return (
    <div data-value-badge="" className={`rounded-xl border border-border bg-surface px-3.5 py-3 shadow-sm ${className}`}>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <div data-value-side="at stake" data-value-stake-source={fromEstimate ? 'estimate' : 'measured'}>
          <p className="text-caption font-semibold uppercase tracking-[0.14em] text-text-secondary">{fromEstimate ? 'At stake (estimated)' : 'At stake'}</p>
          <p data-value-headline="at stake" className={`mt-0.5 text-2xl font-bold tabular-nums leading-none ${headStake ? 'text-warning-fg' : 'text-text-secondary'}`}>
            {headStake ? headStake.text : 'none yet'}
          </p>
        </div>
        <div data-value-side="saved">
          <p className="text-caption font-semibold uppercase tracking-[0.14em] text-text-secondary">Saved</p>
          <p data-value-headline="saved" className={`mt-0.5 text-xl font-bold tabular-nums leading-none ${headSaved ? 'text-success-fg' : 'text-text-secondary'}`}>
            {headSaved ? headSaved.text : 'none saved yet'}
          </p>
          {fromEstimate && <p data-value-saved-why="" className="mt-1 text-caption text-text-secondary">The MVP has not published a measured value yet.</p>}
        </div>
      </div>
      {secondary.length > 0 && (
        <ul data-value-secondary="" aria-label="Other amounts" className="mt-2 flex flex-wrap gap-1.5 text-caption text-text-secondary">
          {secondary.map((chip) => (
            <li key={`${chip.side}:${chip.kind}:${chip.unit}`} data-value-chip={chip.unit} data-value-kind={chip.kind} data-value-side={chip.side}
              className="rounded-md border border-border px-1.5 py-0.5 tabular-nums">
              {chip.side === 'saved' ? `${chip.text} saved` : chip.text}
            </li>
          ))}
        </ul>
      )}
      {meta && <p data-value-mvps="" className="mt-2 text-caption text-text-secondary">{meta}</p>}
    </div>
  );
}
