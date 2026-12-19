import { isCalculated } from './valueBulk.js';
import { inspireScoreFromUc } from './useCaseFields.js';

// REQ-AUD-01 (D-C49-04): the default results list leads with at most `cap` use cases: the ones with a calculated value, highest value first,
// then (only while fewer than `cap` are calculated) the highest-scored ones with none, flagged notYetCalculated. Nothing leaves the full list.
const amountOf = (saved) => Number(saved?.yearly?.total?.amount) || 0;
export function valueShortlist(useCases, calculatedById, trackingIdOf, cap = 20) {
  const saved = (uc) => calculatedById?.[trackingIdOf(uc)];
  const have = useCases.filter((uc) => isCalculated(saved(uc))).sort((a, b) => amountOf(saved(b)) - amountOf(saved(a)));
  const fill = useCases.filter((uc) => !isCalculated(saved(uc))).sort((a, b) => (inspireScoreFromUc(b) ?? -Infinity) - (inspireScoreFromUc(a) ?? -Infinity))
    .slice(0, Math.max(0, cap - have.length)).map((uc) => ({ uc, notYetCalculated: true }));
  return { shortlist: [...have.slice(0, cap).map((uc) => ({ uc, notYetCalculated: false })), ...fill], total: useCases.length };
}

// REQ-595a: the shortlist is chosen by saved totals, but the Value a year column shows more (a measured MVP value, a rounded total). The rows that show a value go first,
// highest shown value first (stable); the rows that show none keep the shortlist order (calculated, then by score), so the column never reads out of order.
export const orderByShownValue = (entries, shownAmountOf) => {
  const shown = entries.map((e, i) => ({ e, i, a: shownAmountOf(e.uc) }));
  const withValue = shown.filter((x) => x.a != null).sort((x, y) => (y.a - x.a) || (x.i - y.i));
  return [...withValue, ...shown.filter((x) => x.a == null)].map((x) => x.e);
};
