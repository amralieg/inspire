import { amountText, countText, moneyText } from './valueWizard.js';
import { DEFAULT_RAMP } from './valueStory.js';
import { meetsBar } from './docgen/agentModel.js';
import { spanText } from './valueLabels.js';

// REQ-594: the pure model the value dialog draws from (plan, answers, yearly). It names terms, picks charts and grades RAG;
// every amount is the server's (valueCasePlan yearlyOf, valueProjection projectionOf), never computed twice.
const num = (v) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : null);

// { text, terms[] }: volume x (ticked kinds) x credit share = total. Before a preview the total reads "Not set".
export function totalFormulaOf({ plan, answers, yearly }) {
  const currency = yearly?.currency || answers?.currency;
  const groups = plan?.groups || [];
  const noun = plan?.case_noun || 'record';
  const scoped = groups.length ? null : num(answers?.scope?.rows_after);
  const volume = scoped ?? (groups.length ? groups.reduce((s, g) => s + (num(g.records_per_year) || 0), 0) : null);
  const unit = groups.length ? `${noun}s a year${Number(plan?.days) > 0 ? ` (scaled from ${spanText(plan.days)} of data)` : ''}` : `${noun}s in scope`;
  const label = volume === null ? 'Not set' : `${countText(volume)} ${unit}`;
  const terms = [{ id: 'volume', label, unit, value: volume, source: groups.length || scoped !== null ? 'data' : 'assumption' }];
  for (const d of (plan?.drivers || []).filter((x) => answers?.drivers?.[x.id]?.on)) {
    const amount = num((yearly?.parts || []).find((p) => p.id === d.id)?.amount);
    terms.push({ id: d.id, label: d.label, value: amount, source: answers.drivers[d.id].source || 'input', text: amount === null ? d.label : `${d.label} ${moneyText(currency, amount)}` });
  }
  const pct = num(answers?.attribution_pct);
  terms.push({ id: 'credit', label: `${amountText(pct ?? 100)}%`, value: pct ?? 100, source: 'input' });
  const kinds = terms.filter((t) => t.id !== 'volume' && t.id !== 'credit').map((t) => t.text);
  const total = num(yearly?.total?.amount);
  const end = total === null ? 'Not set' : `${moneyText(currency, total)} a year`;
  return { text: `${terms[0].label} × (${kinds.join(' + ')}) × ${terms.at(-1).label} = ${end}`, terms };
}

// Pages inside "Each kind", fixed order.
export function extraStepsOf(plan) {
  return [(plan?.economic_factors || []).length && 'economy', (plan?.drivers || []).some((d) => d.id === 'brand_perception') && 'brand', (plan?.external_factors || []).length && 'external'].filter(Boolean);
}

// Y1-Y3: CAPEX is the build cost in year 1, OPEX the run cost every year, net = likely - capex - opex.
// The share captured each year, as fractions of 1.
export const rampShares = (economics) => (economics?.ramp_pct || DEFAULT_RAMP).map((r) => Number(r) / 100);

export function projectionRows(projection, economics) {
  const build = num(economics?.build_cost) || 0;
  const run = num(economics?.run_cost_per_year) || 0;
  return (projection?.years || []).map((y, i) => {
    const capex = i === 0 ? build : 0;
    return { year: y.year, gross: y.likely, capex, opex: run, net: y.likely - capex - run };
  });
}

export function ragOf(metric, value, range) {
  const v = num(value);
  if (metric === 'payback') return v !== null && v <= 12 ? 'green' : v !== null && v <= 24 ? 'amber' : 'red';
  if (v === null) return 'red';
  if (metric === 'roi') return v >= 1 ? 'green' : v >= 0 ? 'amber' : 'red';
  if (metric === 'data_share') return v >= 0.5 ? 'green' : v >= 0.25 ? 'amber' : 'red';
  if (metric === 'amount') {
    if (!range) return 'green';
    if (v > range.high) return v <= 2 * range.high ? 'amber' : 'red';
    return v < range.low ? 'amber' : 'green';
  }
  return 'red';
}

const LEAD = { 'AVOID RISK': 'loss_curve', 'GROW REVENUE': 'ramp_curve', 'REDUCE COST': 'cost_waterfall' };

// Deterministic: lead chart by the verb of the largest part, parts_bars when 2+ parts, projection_bars always.
export function chartSetOf({ yearly }) {
  const parts = yearly?.parts || [];
  const top = parts.reduce((a, p) => (!a || p.amount > a.amount ? p : a), null);
  return [LEAD[top?.verb], parts.length > 1 && 'parts_bars', 'projection_bars'].filter(Boolean);
}

// REQ-611 C: the run's expected ROI over the use cases that meet the bar and have a server projection: (sum value - sum cost) / sum cost over 3 years,
// never a mean of ratios. A use case with no cost is left out (and counted). items: [{ uc, yearly }].
export function runRoi(items) {
  const rows = items.filter(({ uc, yearly }) => meetsBar(uc) && yearly?.projection).map(({ yearly }) => ({ ...yearly.projection, currency: yearly.currency }));
  const costed = rows.filter((p) => Number(p.cost_3y) > 0 && !p.gross_only);
  const value = costed.reduce((s, p) => s + Number(p.gross_3y || 0), 0);
  const cost = costed.reduce((s, p) => s + Number(p.cost_3y), 0);
  return { roi: cost > 0 ? (value - cost) / cost : null, value, cost, costed: costed.length, total: rows.length, left_out: rows.length - costed.length, currency: costed[0]?.currency || '' };
}
