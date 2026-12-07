import { valueChips } from './valueLedger.js';
import { plural } from './plural.js';
import disclaimer from '../../../backend/lib/valueDisclaimer.json' with { type: 'json' };

// REQ-434: one text shared with the backend answers (backend/lib/valueDisclaimer.json); no copy of the words lives here.
export const VALUE_DISCLAIMER = disclaimer.full;
export const VALUE_DISCLAIMER_SHORT = disclaimer.short;
// REQ-594m: the three disclaimers beside every headline value: an estimate, overlap, already realised.
export const VALUE_DISCLAIMER_POINTS = [disclaimer.full, disclaimer.overlap, disclaimer.realised];
export const VALUE_BRIEF = disclaimer.brief; // the same three points in one short line, where room is tight (footnotes, designs)
export const VALUE_CAVEATS = VALUE_DISCLAIMER_POINTS.join(' '); // the same three as one paragraph, for the exports

// REQ-432: the words of the value line on a use case card. The App shows English labels; every label of the line lives here, so one
// translation hook covers them all.
export const VALUE_LABELS = {
  calculate: 'Calculate',
  perYear: 'Per Year',
  calculating: 'Calculating',
  retry: 'Retry',
};

// REQ-497: the two words a value's status shows. Internal status keys ('estimated', 'calculated') and API fields stay as they are.
// A value saved without the accept tick (Calculate now) is a Provisional estimate; one saved with "Accept and save" is a Reviewed calculation.
export const STATUS_LABELS = { estimated: 'Provisional estimate', calculated: 'Reviewed calculation' };
export const statusLabel = (calculated) => (calculated ? STATUS_LABELS.calculated : STATUS_LABELS.estimated);
export const statusLabelOf = (key) => STATUS_LABELS[key] || key;
// "3 reviewed calculations · 2 provisional estimates"
export const statusCounts = (nCalculated, nEstimated) => `${nCalculated} ${STATUS_LABELS.calculated.toLowerCase()}${Number(nCalculated) === 1 ? '' : 's'} · ${nEstimated} ${STATUS_LABELS.estimated.toLowerCase()}${Number(nEstimated) === 1 ? '' : 's'}`;

// REQ-472 (e): the dialog title names the use case it values.
export const dialogTitleFor = (name) => `Calculating Value at Stake for ${name}`;

const count = (n) => Number(n).toLocaleString('en-US');

// "$15M (Provisional estimate)": the largest amount in its own currency or unit, with how many other currencies or units follow.
// An estimate carries three significant digits at most: $405,556 reads "$406K".
// C47-CUJ-B-BUG-02 (D-C47-06, REQ-448, REQ-454): the run header's "Why?" rows, per currency: Reviewed + Provisional - not counted = Total.
// totals = run.totals (what the total counts), excluded = run.excluded (provisional estimates outside the usual range, not counted). The
// provisional row names every provisional estimate, so it is never a bare 0 while some exist; the not-counted row takes the excluded ones out.
const cents = (n) => Math.round(n * 100) / 100;
export function whyRows(totals, excluded) {
  const out = new Map((excluded || []).filter((e) => Number(e.amount) > 0).map((e) => [e.currency, e]));
  const list = [...(totals || []), ...[...out.keys()].filter((c) => !(totals || []).some((t) => t.currency === c)).map((currency) => ({ currency, amount: 0, calculated: null, estimated: 0 }))];
  return list.flatMap((t) => {
    const x = out.get(t.currency);
    const left = x ? Number(x.amount) : 0;
    return [
      t.calculated != null && { kind: 'calculated', currency: t.currency, amount: Number(t.calculated) },
      (t.estimated != null || left) && { kind: 'estimated', currency: t.currency, amount: cents((Number(t.estimated) || 0) + left) },
      left > 0 && { kind: 'excluded', currency: t.currency, amount: -left, n: Number(x.n) || 0 },
      t.amount != null && { kind: 'total', currency: t.currency, amount: Number(t.amount) },
    ].filter(Boolean);
  });
}

export const threeDigits = (n) => (Number.isFinite(n) && n !== 0 ? Number(n.toPrecision(3)) : n);

export function yearlyHeadline(yearly) {
  const entries = Array.isArray(yearly?.entries) ? yearly.entries.map((e) => ({ ...e, amount: threeDigits(Number(e.amount)) })) : [];
  const { shown, more } = valueChips(entries, 1);
  return shown.length ? { text: `${shown[0].text} (${statusLabel(yearly?.calculated)})`, more } : null;
}

// "3 months" or "12 days": the span of data a yearly count was scaled from.
export const spanText = (d) => (Number(d) >= 45 ? `${Math.round(Number(d) / 30)} months` : plural(Number(d), 'day'));

// One plain sentence that says what the number rests on.
export function yearlyBasis(yearly) {
  const b = yearly?.basis;
  if (!b) return '';
  return `Measured on ${count(b.sampled_records)} of ${count(b.eligible_records)} records, scaled to all of them, and to a year from ${spanText(b.days)} of data.`;
}

// RC7W-W4-08: a saved-by that is a raw user id (the App could not read an email) reads "You"; an email or a name shows as saved.
export const savedByText = (who) => (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(who || '').trim()) ? 'You' : String(who || ''));
