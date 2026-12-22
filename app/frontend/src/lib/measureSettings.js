import { HOLDOUT_SHARE_DEFAULT, impactPartSummary, withMoneyRule } from './implementWizard.js';
import { plainBusiness } from './docgen/docText.js';
import { moneyPartsOf } from './moneyParts.js';
import { moneySummaryOf } from './moneyDefaults.js';
import { kpiTargetOf, withKpiTarget } from './targetKpi.js';

// REQ-457: the MVP's measure settings (money, target KPI, hold back) live in the value wizard. These helpers move them between the build spec
// and the saved answers (PUT /api/inspire/value/answers), and list them as the read-only rows of "How the MVP measures it".
export const MEASURE_FIELDS = ['money', 'kpi', 'holdout'];

export const MEASURE_LABELS = { currency: 'Currency',
  window: 'Periods and statuses', off: 'Value stops when the use case is off', kpi: 'Target KPI', holdout: 'Hold back a control group' };
const isMap = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

// The untouched default hold back (every new spec carries it) is no answer yet: with no money and no KPI picked it stays out of the saved answers,
// and the default seeds it again on the next opening.
const untouchedHoldout = (spec) => !isMap(spec?.money) && !kpiTargetOf(spec) && spec?.holdout?.enabled === true && spec.holdout.share === HOLDOUT_SHARE_DEFAULT;

// The spec's measure fields as saved answers; a field the spec does not have is left out.
export function measureAnswersOf(spec) {
  const kpi = kpiTargetOf(spec);
  return { ...(isMap(spec?.money) ? { money: spec.money } : {}), ...(kpi ? { kpi: { name: kpi } } : {}), ...(isMap(spec?.holdout) && !untouchedHoldout(spec) ? { holdout: spec.holdout } : {}) };
}

// The inverse: answers write their fields into the spec; a field the answers do not have leaves the spec field as it is.
export function specWithMeasure(spec, answers) {
  let next = spec;
  if (isMap(answers?.money)) next = withMoneyRule(next, answers.money);
  if (isMap(answers?.kpi)) next = withKpiTarget(next, answers.kpi.name);
  if (isMap(answers?.holdout)) next = { ...next, holdout: answers.holdout };
  return next;
}

// The first seed of a new build spec from the saved answers (REQ-435, REQ-457). A new spec already carries the default hold back, so a saved one replaces
// that untouched default (a hold back the person changed stays); money falls back to `defaultMoney` and the KPI is taken only when the spec has none.
export function specSeededFromSaved(spec, answers, defaultMoney) {
  const withMoney = withMoneyRule(spec, answers?.money || defaultMoney);
  const next = !kpiTargetOf(withMoney) && answers?.kpi?.name ? withKpiTarget(withMoney, answers.kpi.name) : withMoney;
  const h = next.holdout;
  const untouched = !isMap(h) || (h.enabled === true && h.share === HOLDOUT_SHARE_DEFAULT);
  return isMap(answers?.holdout) && untouched ? { ...next, holdout: answers.holdout } : next;
}

// One read-only row per setting, in the order of the Measure decisions (REQ-473: no method, movement or sign question).
export function measureRows(spec) {
  const parts = [...moneyPartsOf(), 'kpi', 'holdout'];
  const summaryOf = (id) => (id === 'kpi' || id === 'holdout' ? impactPartSummary(spec || {}, id) : moneySummaryOf(spec?.money, id));
  return parts.map((id) => ({ id, label: MEASURE_LABELS[id], summary: plainBusiness(summaryOf(id)) }));
}

// The measure fields a saved answers object carries, so a Save from a place that does not edit them keeps them.
export function measureOfSaved(saved) {
  return isMap(saved) ? Object.fromEntries(MEASURE_FIELDS.filter((k) => saved[k] !== undefined && saved[k] !== null).map((k) => [k, saved[k]])) : {};
}
