import { plural } from '../lib/plural';
import { valueChips } from '../lib/valueLedger';

const isCount = (entry) => entry?.kind === 'count';
const amountsOf = (entries) => (Array.isArray(entries) ? entries : []).filter((entry) => !isCount(entry));
const countsOf = (entries) => (Array.isArray(entries) ? entries : []).filter(isCount);

const headlines = (atStake, saved) => [valueChips(amountsOf(atStake), 1).shown[0], valueChips(amountsOf(saved), 1).shown[0]];

export function ValueRowLine({ atStake, saved, measured = true, className = '' }) {
  if (!measured) return null;
  const [stake, save] = headlines(atStake, saved);
  if (!stake && !save) return null;
  return (
    <p data-row-value="" className={`flex flex-wrap items-baseline gap-x-3 text-xs leading-5 ${className}`}>
      {stake && <span data-value-side="at stake"><span className="text-text-secondary">At stake </span><span data-value-headline="at stake" className="font-bold tabular-nums text-warning-fg">{stake.text}</span></span>}
      {save && <span data-value-side="saved"><span className="text-text-secondary">Saved </span><span data-value-headline="saved" className="font-bold tabular-nums text-success-fg">{save.text}</span></span>}
    </p>
  );
}

export default function ValueBadge({ atStake, saved, measured = true, mvps = null, className = '' }) {
  if (!measured) {
    return <p data-value-state="not-measured" className={`text-xs leading-snug text-text-secondary ${className}`}>Not measured yet</p>;
  }
  const stake = valueChips(amountsOf(atStake), Infinity).shown;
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
        <div data-value-side="at stake">
          <p className="text-caption font-semibold uppercase tracking-[0.14em] text-text-secondary">At stake</p>
          <p data-value-headline="at stake" className={`mt-0.5 text-2xl font-bold tabular-nums leading-none ${headStake ? 'text-warning-fg' : 'text-text-secondary'}`}>
            {headStake ? headStake.text : 'none yet'}
          </p>
        </div>
        <div data-value-side="saved">
          <p className="text-caption font-semibold uppercase tracking-[0.14em] text-text-secondary">Saved</p>
          <p data-value-headline="saved" className={`mt-0.5 text-xl font-bold tabular-nums leading-none ${headSaved ? 'text-success-fg' : 'text-text-secondary'}`}>
            {headSaved ? headSaved.text : 'none saved yet'}
          </p>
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
