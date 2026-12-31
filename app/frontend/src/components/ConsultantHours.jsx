import { useState } from 'react';
import { consultantPrefs, setConsultantPrefs, consultantSaved, CONSULTANT_DEFAULTS } from '../lib/consultantSaved';

// REQ-609: the one editor of the consultant-cost figures (hours each use case, MVP and document, and the rate). The Review card and
// Settings render this same component. `counts` (the run's use_cases, mvps, docs) adds the count and total columns; without it only the figures show.
const ROWS = [['use_cases', 'hours_per_use_case', 'Use cases written'], ['mvps', 'hours_per_mvp', 'MVPs built'], ['docs', 'hours_per_doc', 'Documents written']];
const draftOf = () => ({ ...CONSULTANT_DEFAULTS, ...consultantPrefs().overrides });
const inputCls = 'w-20 rounded-md border border-border bg-surface px-2 py-1 text-end text-sm tabular-nums text-text-primary';

export function ConsultantHours({ counts, onDraft, className = '' }) {
  const [draft, setDraft] = useState(draftOf);
  const [saved, setSaved] = useState(false);
  const edit = (next) => { setDraft(next); setSaved(false); onDraft?.(next); };
  const got = counts ? consultantSaved(counts, draft) : null;
  const num = (v) => Number(v) || 0;
  return (
    <div data-consultant-hours="" className={className}>
      <table className="w-full border-collapse text-sm tabular-nums">
        <thead>
          <tr className="text-start text-caption font-semibold text-text-secondary">
            <th scope="col" className="py-1 pe-2 text-start font-semibold">Work go/inspire did</th>
            {counts && <th scope="col" className="px-2 text-end font-semibold">Count</th>}
            <th scope="col" className="px-2 text-end font-semibold">Hours each</th>
            {counts && <th scope="col" className="ps-2 text-end font-semibold">Hours</th>}
          </tr>
        </thead>
        <tbody>
          {ROWS.map(([count, key, label]) => (
            <tr key={key} className="border-t border-border">
              <td className="py-1 pe-2">{label}</td>
              {counts && <td className="px-2 text-end">{num(counts[count])}</td>}
              <td className="px-2 text-end"><input type="number" min="1" aria-label={`Hours for each ${label.toLowerCase()}`} value={draft[key]} onChange={(e) => edit({ ...draft, [key]: e.target.value })} className={inputCls} /></td>
              {counts && <td className="ps-2 text-end">{num(counts[count]) * num(draft[key])}</td>}
            </tr>
          ))}
          {counts && <tr className="border-t border-border font-bold"><td className="py-1" colSpan={3}>Total</td><td className="ps-2 text-end">{`${got.hours} hours`}</td></tr>}
        </tbody>
      </table>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-caption text-text-secondary">
          {`Rate per hour (${CONSULTANT_DEFAULTS.currency})`}
          <input type="number" min="1" aria-label="Rate per hour" data-setting="consultant_rate" value={draft.rate_per_hour} onChange={(e) => edit({ ...draft, rate_per_hour: e.target.value })} className={inputCls} />
        </label>
        <span className="flex-1" />
        <button data-variant="secondary" type="button" onClick={() => edit(CONSULTANT_DEFAULTS)} className="inline-flex min-h-8 items-center rounded-md border border-border bg-surface px-3 text-sm font-medium text-text-primary hover:bg-bg-subtle">Reset to typical</button>
        <button type="button" onClick={() => { setConsultantPrefs({ rate: draft.rate_per_hour, hours_per_use_case: draft.hours_per_use_case, hours_per_mvp: draft.hours_per_mvp, hours_per_doc: draft.hours_per_doc }); setSaved(true); }}
          className="inline-flex min-h-8 items-center rounded-md bg-primary-solid px-3 text-sm font-semibold text-primary-fg hover:bg-primary-hover">Save for all runs</button>
      </div>
      <p role="status" className="mt-2 text-caption text-text-secondary">{saved ? 'Saved. Every run and Settings use these values.' : counts ? 'The same values are in Settings, under Discovery effort saved.' : 'Every run uses these values.'}</p>
    </div>
  );
}
