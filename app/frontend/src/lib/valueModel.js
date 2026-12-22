import { amountText, countText, moneyText } from './valueWizard.js';
import { DEFAULT_RAMP } from './valueStory.js';
import { spanText } from './valueLabels.js';

// REQ-594: the pure model the value dialog draws from (plan, answers, yearly). It names terms, picks charts and grades RAG;
// every amount is the server's (valueCasePlan yearlyOf, valueProjection projectionOf), never computed twice.
const num = (v) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : null);

// { text, terms[] }: volume x (ticked kinds) x credit share = total. Before a preview the total reads "Not set".
export function totalFormulaOf({ plan, answers, yearly }) {
  const currency = yearly?.currency || answers?.currency;
  const groups = plan?.groups || [];
  const noun = plan?.case_noun || 'record';
  // C86-VALUE-RECORDS0: the plan's groups arrive only after Next; until then the volume is the rows the chosen scope counted (the server's number), never 0.
  const scoped = groups.length ? null : num(answers?.scope?.rows_after);
  // An unknown count (no groups, no scoped rows yet) is null, never 0: the box reads "Not set" until the server's number is in.
  const counted = groups.map((g) => num(g.records_per_year)).filter((n) => n !== null);
  const volume = scoped ?? (counted.length ? counted.reduce((s, n) => s + n, 0) : null);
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

// REQ-594g: the share of the formula's terms (not the credit share) read from the data, 0-1; it feeds the data_share RAG.
export const dataShareOf = (terms) => { const t = (terms || []).filter((x) => x.id !== 'credit'); return t.length ? t.filter((x) => x.source === 'data').length / t.length : 0; };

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
  if (metric === 'data_share') return v >= 0.5 ? 'green' : v >= 0.25 ? 'amber' : 'red';
  if (metric === 'amount') {
    if (!range) return 'green';
    if (v > range.high) return v <= 2 * range.high ? 'amber' : 'red';
    return v < range.low ? 'amber' : 'green';
  }
  return 'red';
}

const LEAD = { 'AVOID RISK': 'loss_curve', 'GROW REVENUE': 'ramp_curve', 'REDUCE COST': 'cost_waterfall' };
// REQ-824: one icon name (lib/iconWords.js names) per value kind, and the kind each lead chart draws.
export const VERB_ICON = { 'AVOID RISK': 'shield', 'GROW REVENUE': 'trendUp', 'REDUCE COST': 'coin' };
export const VERB_OF = Object.fromEntries(Object.entries(LEAD).map(([v, k]) => [k, v]));

// REQ-824, deterministic, from the use case's own data: lead chart by the value kind (verb) with the largest summed amount, parts_bars
// when 2+ parts, projection_bars always: last when year 1 is at least 60% of year 3, else first (a slow ramp leads with the years).
export function chartSetOf({ yearly }) {
  const parts = yearly?.parts || [];
  const byVerb = {};
  for (const p of parts) if (LEAD[p.verb]) byVerb[p.verb] = (byVerb[p.verb] || 0) + (Number(p.amount) || 0);
  const [top] = Object.entries(byVerb).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const ys = yearly?.projection?.years || [];
  const slow = ys.length > 1 && Number(ys[0].likely) < 0.6 * Number(ys.at(-1).likely);
  const body = [LEAD[top?.[0]], parts.length > 1 && 'parts_bars'].filter(Boolean);
  return slow ? ['projection_bars', ...body] : [...body, 'projection_bars'];
}
