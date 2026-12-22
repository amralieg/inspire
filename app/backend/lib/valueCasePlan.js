// REQ-436: the case plan. The model only names the case, the filter, the groupings, the metrics and, per driver, which input comes from
// the data and which is an estimate; every name it gives is checked against the table columns and valueDrivers.json. The arithmetic is
// valueDriversCalc (the one formula implementation); this file builds the plan, the grouped SQL and the C4 yearly.
const VDC = require('./valueDriversCalc');
const { binder } = require('./sqlBinder');
const { parseExactJson } = require('./exactJson');
const { replyContent } = require('./appFeedback');
const VY = require('./valueYearly');
const { quoteColumn: quote } = require('./inspireImplement');
const GR = require('./groupingRule');
const VP = require('./valuePlausibility');
const VS = require('./valueScope');

const DEF = VDC.DEFINITION;
const { GROUP_MIN_RECORDS, GROUP_MAX_GROUPS } = GR;
const OTHER = 'Other';
const OPS = ['=', '!=', '>', '>=', '<', '<=', 'is_not_null'];
const NULL_WORDS = new Set(['null', 'none', 'nil', 'nan', 'n/a', 'na', '(null)', '<null>']);
const AGGS = ['avg', 'sum_per_year'];
const NUMERIC = /^(tinyint|smallint|int|integer|bigint|long|float|double|decimal|numeric|short|byte)/i;
const VERBS = { time_saved: 'REDUCE COST', productivity: 'REDUCE COST', cost_cut: 'REDUCE COST', revenue_uplift: 'GROW REVENUE', risk_avoided: 'AVOID RISK', brand_perception: 'GROW REVENUE', external_factor: 'GROW REVENUE' };
const DEFAULTS = {
  events_per_year: 1000, people: 1, hours_saved: 1, cost_per_hour: 50, headcount: 10, cost_per_person_year: 60000, gain_pct: 10,
  base_revenue_per_year: 0, uplift_pct: 5, spend_per_year: 0, cut_pct: 10, incidents_per_year: 100, cost_per_incident: 1000, reduction_pct: 30,
  customers_reached: 10000, value_per_customer: 200, retention_uplift_pct: 2, months_active: 6,
};
const ASSUMED = 'assumed: please confirm'; // the text of an input the model did not price from the data
const NO_BASIS = ['base_revenue_per_year', 'spend_per_year']; // REQ-768 REQ-770: no data and no basis means no number: 0 and a plain "not known", never a flat placeholder
const ROWS_ONLY = ['hours_saved']; // REQ-768: the time a task takes is in no column; a why that merely mentions a numeric column ("checking the amount") is no basis for it
const assumedWhy = (id) => (NO_BASIS.includes(id) ? `not known: set it, ${ASSUMED}` : ASSUMED);
const DATA_BY_DEFAULT = ['incidents_per_year', 'events_per_year'];
const MAX_YEARLY_USD = VP.MAX_YEARLY_USD; // REQ-654: the most one use case can be worth in a year; no business case is larger
const DISCLAIMER = 'These figures are estimates built from the records go/inspire counted and the numbers you confirm; they are not a forecast.';
const ID_SHAPE = /^[a-z][a-z0-9_]{0,30}$/;

const text = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const round2 = (n) => Math.round(n * 100) / 100;
const nameOf = (c) => String(c.column_name ?? c.name ?? '');

function askOf(def, input, source) {
  const base = { id: input.id, label: input.label, kind: input.kind, help: input.help };
  if (source) return { ...base, ...source };
  if (DATA_BY_DEFAULT.includes(input.id)) return { ...base, source: 'data', metric: 'records' };
  return { ...base, source: 'estimate', default: DEFAULTS[input.id], why: assumedWhy(input.id), assumed: true };
}

// REQ-654: a data ask must fit its input. A record count feeds a count; a yearly sum feeds a yearly total (`..._per_year`); an average feeds a per-unit input.
// Anything else multiplies a total by a total (a yearly sum used as a cost per hour), the root of $1344873046875B.
function fits(input, metric, metrics) {
  const total = /_per_year$/.test(input.id);
  if (metric === 'records') return input.kind === 'count';
  return ((metrics || []).find((m) => m.id === metric) || {}).agg === 'sum_per_year' ? total : !total;
}

function baseGroupings(columns, asked) {
  const dates = VY.dateColumnsOf(columns);
  const text_ = columns.filter((c) => !NUMERIC.test(String(c.data_type)) && !dates.includes(c));
  const first = asked && columns.find((c) => nameOf(c) === asked) ? asked : (text_[0] ? nameOf(text_[0]) : '');
  return first ? [{ column: first, label: `By ${first.replace(/_/g, ' ')}` }] : [];
}

function shell(columns, groupBy) {
  const groupings = baseGroupings(columns, groupBy);
  return { case_noun: 'record', case_filter: null, groupings, grouping: groupings[0] ? groupings[0].column : '', metrics: [],
    drivers: DEF.drivers.map((d) => ({ id: d.id, label: d.label, verb: VERBS[d.id], on: false, why: '', asks: d.inputs.map((i) => askOf(d, i)) })),
    model: null, disclaimer: DISCLAIMER };
}

function fallbackPlan(columns, groupBy = '') {
  const plan = shell(columns || [], groupBy);
  return plan;
}

// REQ-594h: the plan with no model: the kind the use case names is ticked and every ask is priced from its default.
const KIND_WORDS = [['time_saved', /\b(cost|hour|manual)/i], ['revenue_uplift', /\b(revenue|churn|sales|grow)/i], ['risk_avoided', /\b(loss|risk|fraud|late|failure)/i]];
const kindOfUseCase = (uc) => (KIND_WORDS.find(([, re]) => re.test(useCaseText(uc))) || KIND_WORDS[0])[0];

// REQ-753: a plan that ticks no kind (a use case the model had no rule for) still gets the kind the use case names, so it has a value.
function withKindOn(plan, uc) {
  if (plan.drivers.some((d) => d.on)) return plan;
  const on = kindOfUseCase(uc);
  return { ...plan, drivers: plan.drivers.map((d) => ({ ...d, on: d.id === on })) };
}

function defaultPlanOf(uc, columns, groupBy = '') {
  const on = kindOfUseCase(uc);
  const plan = shell(columns || [], groupBy);
  plan.drivers = plan.drivers.map((d) => ({ ...d, on: d.id === on, asks: d.asks.map((a) => (a.source === 'data' ? { ...a, default: DEFAULTS[a.id] } : { ...a, source: 'estimate', metric: undefined, default: DEFAULTS[a.id], why: assumedWhy(a.id), assumed: true })) })); // a record count stays the data's: the amount follows the use case's records
  return { ...plan, model: null, basis: 'defaults' };
}

// ---- the model call ----
// FX-34 (W16 D5): the plan is for one use case. Before, the prompt named only the table, so every use case on a table got the same plan
// and the same defaults, hence the same amount. PLAN_BASIS marks a plan made this way; a saved estimate without it is not shown as current.
const PLAN_BASIS = 'use_case';
const useCaseText = (uc) => {
  if (!uc || typeof uc !== 'object') return '';
  const lines = [['Use case', uc.use_case || uc.name || uc.id], ['Statement', uc.statement], ['Business value', uc.business_value]]
    .map(([k, v]) => [k, text(v, 600)]).filter(([, v]) => v);
  return lines.length ? `\n${lines.map(([k, v]) => `${k}: ${v}`).join('\n')}` : '';
};

function planMessages({ table, columns, useCase = null, rows = null }) {
  const system = [
    'You plan how to put a value per year on one use case over one data table. Answer with one JSON object and nothing else:',
    '{"case_noun": "singular lower case noun for one record, e.g. fraud case",',
    ' "case_filter": {"column": "name", "op": "= | != | > | >= | < | <= | is_not_null", "value": "text"} or null,',
    ' "groupings": [{"column": "name", "label": "By region"}],',
    ' "metrics": [{"id": "short_id", "label": "text", "column": "numeric column", "agg": "avg | sum_per_year"}],',
    ' "drivers": [{"id": "driver id", "label": "name for this case", "on": true, "why": "one line", "asks": [',
    '   {"id": "input id", "source": "data", "metric": "metric id or records"} or {"id": "input id", "source": "estimate", "default": number, "why": "basis: one line naming the row count or column it comes from"}]}]}',
    'Use only the listed columns, the driver ids and the input ids below. records means the number of records per year in the group.',
    `Drivers and inputs: ${DEF.drivers.map((d) => `${d.id} (${d.inputs.map((i) => `${i.id}:${i.kind}`).join(', ')})`).join('; ')}`,
    'For time_saved ask hours_saved: the hours the use case takes off each time, one number. Percent inputs are 0-100. Mark a driver on only when the data supports it.',
    'Every count of events or incidents is source data with metric records; a count of people is a number you propose. Every money or volume input is either source data (a record count, or a sum or average of a numeric column) or a number you propose from the facts below (the row count and the numeric columns); never a round placeholder. The why of a proposed number names those facts, e.g. the row count (quote the Rows figure as given) or the column. A revenue or spend total with no numeric column behind it is the Rows figure times a per-record amount you name in the why; with no such basis give 0, never an invented count of people or events.',
    'Build each driver as a formula over what was read: the Rows count and the kinds of data listed below. Its why says which record count or column each input comes from, so the person can relate the number to their data.',
    'Plan for the use case named below: its filter, drivers and estimates fit what it does, not the table in general. The user\'s own input always wins.',
  ].join('\n');
  const numeric = columns.filter((c) => NUMERIC.test(String(c.data_type))).map(nameOf);
  const dateCount = VY.dateColumnsOf(columns).length;
  const kinds = `${numeric.length} numeric, ${dateCount} date, ${columns.length - numeric.length - dateCount} text or other`;
  const facts = `${Number(rows) > 0 ? `\nRows: ${Number(rows).toLocaleString('en-US')}` : ''}\nKinds of data: ${kinds} columns${numeric.length ? `\nNumeric columns: ${numeric.join(', ')}` : ''}`;
  const user = `Table: ${table}${facts}\nColumns: ${columns.map((c) => `${nameOf(c)} ${c.data_type}`).join(', ')}${useCaseText(useCase)}`;
  return [{ role: 'system', content: system }, { role: 'user', content: user }];
}

// REQ-768: does a "why" name a fact read from the table: the row count (as 1,200 or 1200) or a numeric column?
function namesFact(why, columns, rows) {
  const n = Number(rows);
  const t = String(why).toLowerCase();
  if (n > 0 && t.replace(/,/g, '').includes(String(Math.round(n)))) return true;
  return columns.some((c) => NUMERIC.test(String(c.data_type)) && t.includes(nameOf(c).toLowerCase()));
}

// The model reply as a full plan (without groups); the fallback plan when the reply is not usable JSON.
function planFrom(data, columns, groupBy = '', rows = null) {
  let got;
  try {
    got = parseExactJson(replyContent(data).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''));
  } catch {
    return fallbackPlan(columns, groupBy);
  }
  if (!got || typeof got !== 'object' || Array.isArray(got)) return fallbackPlan(columns, groupBy);
  const known = new Map(columns.map((c) => [nameOf(c), c]));
  const plan = shell(columns, groupBy);
  const noun = text(got.case_noun, 40).toLowerCase();
  if (noun) plan.case_noun = noun;
  const f = got.case_filter;
  if (f && typeof f === 'object' && known.has(String(f.column)) && OPS.includes(f.op)) {
    // C70-CASEPLAN-400: a model that means "has a value" writes `!= null` with the word as text; compared with a DATE or number column that text fails the read (CAST_INVALID_INPUT).
    // The word for no value is the one filter it means (is_not_null) or no filter; it is never a value to compare with.
    const given = f.value === undefined || f.value === null ? '' : text(f.value, 200);
    const noValue = NULL_WORDS.has(given.toLowerCase());
    if (f.op === 'is_not_null' || (f.op === '!=' && noValue)) plan.case_filter = { column: f.column, op: 'is_not_null', value: null };
    else if (given !== '' && !noValue) plan.case_filter = { column: f.column, op: f.op, value: given };
  }
  const groupings = (Array.isArray(got.groupings) ? got.groupings : []).filter((g) => g && known.has(String(g.column)))
    .map((g) => ({ column: String(g.column), label: text(g.label, 60) || `By ${String(g.column).replace(/_/g, ' ')}` })).slice(0, 5);
  if (groupings.length) {
    plan.groupings = groupings;
    plan.grouping = (groupBy && groupings.find((g) => g.column === groupBy) ? groupBy : groupings[0].column);
  }
  const metrics = [];
  for (const m of Array.isArray(got.metrics) ? got.metrics : []) {
    const col = m && known.get(String(m.column));
    if (!col || !NUMERIC.test(String(col.data_type)) || !AGGS.includes(m.agg) || !ID_SHAPE.test(String(m.id)) || metrics.some((x) => x.id === m.id) || m.id === 'records') continue;
    metrics.push({ id: m.id, label: text(m.label, 60) || m.id, column: nameOf(col), agg: m.agg });
  }
  plan.metrics = metrics.slice(0, 8);
  const metricIds = new Set(['records', ...plan.metrics.map((m) => m.id)]);
  const given = new Map((Array.isArray(got.drivers) ? got.drivers : []).filter((d) => d && DEF.drivers.some((x) => x.id === d.id)).map((d) => [d.id, d]));
  plan.drivers = DEF.drivers.map((def) => {
    const d = given.get(def.id) || {};
    const asked = new Map();
    for (const a of Array.isArray(d.asks) ? d.asks : []) {
      const input = a && def.inputs.find((i) => i.id === a.id);
      if (!input || asked.has(input.id) || (a.kind !== undefined && a.kind !== input.kind)) continue;
      if (a.source === 'data' && metricIds.has(String(a.metric)) && fits(input, String(a.metric), plan.metrics)) asked.set(input.id, askOf(def, input, { source: 'data', metric: String(a.metric) }));
      else if (a.source === 'estimate' && Number.isFinite(Number(a.default)) && a.default !== null && a.default !== '' && Number(a.default) >= 0 && (input.kind !== 'pct' || Number(a.default) <= 100)) {
        // REQ-768: with the facts read (rows), a proposed number is a basis only when its why names the row count or a numeric column; any other is marked assumed.
        const why = text(a.why, 160);
        const based = why && (rows === null || namesFact(why, ROWS_ONLY.includes(input.id) || input.kind === 'pct' ? [] : columns, rows));
        // REQ-768 (fix768c): a revenue or spend total whose why gives its own figures (a made-up count times a made-up price) and names no row count or numeric column is a guess: no number, "not known: set it", never the model's figure. A why with no figures of its own keeps the model's number, marked assumed (the value range check tunes it).
        const guess = !based && NO_BASIS.includes(input.id) && /\d/.test(why);
        asked.set(input.id, askOf(def, input, { source: 'estimate', default: guess ? 0 : Number(a.default), why: based ? why : (why && !guess ? `${why} (${assumedWhy(input.id)})` : assumedWhy(input.id)), ...(based ? {} : { assumed: true }) }));
      }
    }
    return { id: def.id, label: text(d.label, 200) || def.label, verb: VERBS[def.id], on: d.on === true, why: text(d.why, 200),
      asks: def.inputs.map((i) => asked.get(i.id) || askOf(def, i)) };
  });
  if (rows !== null) plan.facts = { rows: Number(rows) || 0 }; // REQ-768: the plan was made from the rows read, so its shown inputs carry their basis
  return plan;
}

// ---- the grouped SQL ----
// The plan may have come back from the browser (saved answers), so the filter is checked again here: a known operator on a column name.
function filterSql(f, b) {
  if (!f || typeof f !== 'object' || !OPS.includes(f.op) || !String(f.column || '').trim()) return '';
  if (f.op === 'is_not_null') return ` WHERE ${quote(f.column)} IS NOT NULL`;
  return f.value === undefined || f.value === null ? '' : ` WHERE ${quote(f.column)} ${f.op} ${b.bind(f.value)}`;
}

// The filter and the dated rows: a row with no date counts toward neither the records nor the days (D4).
// REQ-507: the chosen scope (plan.scope: filters and a window of absolute days) adds its bound conditions; its values are bound into `b`'s list.
// RC6-B-08: a date kept as text (textDate) is read through the safe parse, so a row whose value does not parse is not dated.
function whereOf(f, b, dateColumn, scope = null, textDate = false) {
  const base = filterSql(f, b);
  // RC7-B-03: a table with no date column has no dated rows to require: every row counts, over the period the plan states.
  const dated = dateColumn ? `${VY.dateRead(quote(dateColumn), textDate)} IS NOT NULL` : '';
  const chosen = VS.scopeClauses(scope);
  b.parameters.push(...chosen.parameters);
  const all = [...chosen.where, dated].filter(Boolean).join(' AND ');
  if (!all) return base;
  return base ? `${base} AND ${all}` : ` WHERE ${all}`;
}

function groupedSql(GP, scopes, plan, table, dateColumn, textDate = false) {
  const b = binder();
  return GP.statement(scopes, (ctx) => {
    const needed = [dateColumn, plan.grouping, ...plan.metrics.map((m) => m.column), plan.case_filter && plan.case_filter.column, ...VS.scopeColumns(plan.scope)].filter(Boolean);
    const from = GP.previewFrom(table, ctx, needed);
    const f = plan.case_filter;
    const where = whereOf(f, b, dateColumn, plan.scope, textDate);
    const group = plan.grouping ? `COALESCE(CAST(${quote(plan.grouping)} AS STRING), '(blank)')` : "'All'";
    const metrics = plan.metrics.filter((m) => ID_SHAPE.test(String(m.id))).map((m) => `, ${m.agg === 'avg' ? 'AVG' : 'SUM'}(CAST(${quote(m.column)} AS DOUBLE)) AS m_${m.id}`).join('');
    return `SELECT ${group} AS g, COUNT(*) AS records${metrics} FROM ${from}${where}${plan.grouping ? ' GROUP BY 1 ORDER BY records DESC' : ''} LIMIT ${GROUP_MAX_GROUPS}`;
  }, b.parameters);
}

// Rows of the grouped query and the population ({ records, days } of the whole filtered table, from currentCountSql) -> { days, groups }.
// Groups under GROUP_MIN_RECORDS go into "Other", which also holds every record the row list left out, so the total is the population's.
function groupsFrom(rows, plan, population) {
  const days = Math.max(0, Number(population && population.days) || 0);
  const raw = rows.map((r) => ({ g: String(r.g), records: Number(r.records) || 0, row: r })).sort((a, b) => b.records - a.records);
  const kept = raw.filter((r, i) => r.records >= GROUP_MIN_RECORDS && i < GROUP_MAX_GROUPS);
  const rest = raw.filter((r) => !kept.includes(r));
  const total = Number(population && population.records) || 0;
  const cutOff = Math.max(0, total - raw.reduce((s, r) => s + r.records, 0));
  const scale = (n) => round2(VY.extrapolate({ amount: n, sampled: 1, eligible: 1, days }) ?? 0);
  const metricOf = (m, set) => {
    const records = set.reduce((s, r) => s + r.records, 0);
    const col = `m_${m.id}`;
    if (m.agg === 'sum_per_year') return scale(set.reduce((s, r) => s + (Number(r.row[col]) || 0), 0));
    return records ? round2(set.reduce((s, r) => s + (Number(r.row[col]) || 0) * r.records, 0) / records) : 0;
  };
  const make = (g, set, extra = 0) => ({ g, records_per_year: scale(set.reduce((s, r) => s + r.records, 0) + extra), metrics: Object.fromEntries(plan.metrics.map((m) => [m.id, metricOf(m, set)])) });
  const groups = kept.map((r) => make(r.g, [r]));
  if (rest.length || cutOff) groups.push(make(OTHER, rest, cutOff));
  return { days, groups };
}

// ---- the yearly (C4) ----
const dataAsksOf = (driver) => driver.asks.filter((a) => a.source === 'data');

const isRevenuePart = (p) => p.id === 'revenue_uplift' || p.verb === VERBS.revenue_uplift;
const isFactorPart = (p) => p.id === 'economic_trend' || /^factor_/.test(p.id);
const FACTOR_LIMIT = 50;
// FX-97: the plan's factors (the old single economic_trend of a stored plan reads as one factor bounded by its options).
function factorsOfPlan(plan) {
  if (plan && Array.isArray(plan.economic_factors) && plan.economic_factors.length) return plan.economic_factors.filter((f) => f && ID_SHAPE.test(String(f.id)));
  const options = plan && plan.economic_trend && Array.isArray(plan.economic_trend.options) ? plan.economic_trend.options : [];
  if (!options.length) return [];
  const pcts = options.map((o) => Number(o.pct));
  const likely = options.find((o) => o.id === plan.economic_trend.likely) || options[0];
  return [{ id: 'economic_trend', label: 'Economic trend', why: likely.why || '', likely_pct: Number(likely.pct), min_pct: Math.min(...pcts), max_pct: Math.max(...pcts) }];
}
// The ticked factors of the answers as {id, label, pct}, each pct clamped to the factor's own bounds. An unknown factor or option is an error.
function factorEffects(plan, answers, errors) {
  const effects = [];
  const asked = answers && answers.economic_factors && typeof answers.economic_factors === 'object' ? answers.economic_factors : {};
  const known = factorsOfPlan(plan);
  for (const [id, a] of Object.entries(asked)) {
    if (!a || a.on !== true) continue;
    const f = known.find((x) => x.id === id);
    if (!f) { errors.economic_factors = `"${id}" is not a market or customer factor of this plan.`; continue; }
    const lo = Math.max(-FACTOR_LIMIT, Number(f.min_pct));
    const hi = Math.min(FACTOR_LIMIT, Number(f.max_pct));
    const raw = Number.isFinite(Number(a.pct)) && a.pct !== '' && a.pct !== null ? Number(a.pct) : Number(f.likely_pct);
    effects.push({ id: id === 'economic_trend' ? id : `factor_${id}`, label: f.label, pct: Math.max(lo, Math.min(hi, raw)) });
  }
  const old = answers && answers.economic_trend && typeof answers.economic_trend === 'object' ? answers.economic_trend : null;
  if (old && old.on === true && !(asked.economic_trend && typeof asked.economic_trend === 'object')) {
    const option = ((plan && plan.economic_trend && plan.economic_trend.options) || []).find((o) => o.id === old.option);
    if (!option) errors.economic_trend = `"${old.option}" is not an economic trend option of this plan.`;
    else effects.push({ id: 'economic_trend', label: option.label, pct: Number(option.pct) });
  }
  return effects;
}

// REQ-782 "Your adjustments": a percent always multiplies, an amount always adds; percents first, so the order of the rows never changes the result.
const ADJ_MAX = 20;
function adjustmentsOf(answers, driverIds, errors) {
  const raw = answers && answers.adjustments;
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) { errors.adjustments = 'Your adjustments must be a list.'; return []; }
  if (raw.length > ADJ_MAX) { errors.adjustments = `Use at most ${ADJ_MAX} adjustments.`; return []; }
  const rows = [];
  for (const r of raw) {
    const row = r && typeof r === 'object' ? r : {};
    const name = String(row.name ?? '').trim().slice(0, 80);
    if (!name || row.value === 0) continue;
    const bad = !['pct', 'amt'].includes(row.how) ? 'it must add an amount or a percent'
      : !['up', 'down'].includes(row.dir) ? 'it must go up or down'
      : !(typeof row.value === 'number' && Number.isFinite(row.value) && row.value >= 0) ? 'its value must be a number of 0 or more'
      : row.how === 'pct' && row.dir === 'down' && row.value > 100 ? 'a percent down cannot be over 100'
      : row.to !== 'total' && !driverIds.includes(row.to) ? 'it must apply to the total or to one of the value kinds'
      : '';
    if (bad) { errors.adjustments = `Adjustment "${name}": ${bad}.`; continue; }
    rows.push({ id: String(row.id ?? ''), name, how: row.how, dir: row.dir, value: row.value, to: row.to, why: String(row.why ?? '').trim().slice(0, 200), delta: 0 });
  }
  return rows;
}
// The amount after the rows (percents, then amounts, clamped at 0); each row keeps the money change it made.
function applyRows(amount, rows) {
  let a = amount;
  for (const how of ['pct', 'amt']) {
    for (const r of rows.filter((x) => x.how === how)) {
      const s = r.dir === 'up' ? 1 : -1;
      const next = Math.max(0, how === 'pct' ? a * (1 + (s * r.value) / 100) : a + s * r.value);
      r.delta += next - a;
      a = next;
    }
  }
  return a;
}

// REQ-768: what the shown input comes from: the records or numeric column read (data), or a marked assumption (anything else).
function basisOf(ask, tuned, plan) {
  if (ask.source === 'data' && tuned) {
    const m = (plan.metrics || []).find((x) => x.id === ask.metric);
    return { basis: m ? `${m.agg === 'sum_per_year' ? 'sum' : 'average'} of ${m.column} read from the data` : `${plan.case_noun || 'record'} count read from the data` };
  }
  return { assumed: true, basis: ask.why && !/^assumed/.test(ask.why) ? ask.why : ASSUMED };
}

// { yearly } or { errors: { <driver id | 'currency'>: message } }. Pure arithmetic: no SQL.
function yearlyOf(plan, answers) {
  const drivers = Array.isArray(plan && plan.drivers) ? plan.drivers.filter((d) => DEF.drivers.some((x) => x.id === d.id) && Array.isArray(d.asks)) : [];
  const allGroups = Array.isArray(plan && plan.groups) ? plan.groups : [];
  const given = answers && answers.drivers && typeof answers.drivers === 'object' ? answers.drivers : {};
  const excluded = new Set(Array.isArray(answers && answers.excluded_groups) ? answers.excluded_groups.map(String) : []);
  const groups = allGroups.filter((g) => !excluded.has(String(g.g)));
  const errors = {};
  const adjustments = adjustmentsOf(answers, drivers.map((d) => d.id), errors);
  const currency = String((answers && answers.currency) ?? '').trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) errors.currency = 'Choose the currency of the value as a three-letter code such as USD.';
  const a = DEF.attribution;
  const attribution = answers && answers.attribution_pct !== undefined && answers.attribution_pct !== null && answers.attribution_pct !== '' ? Number(answers.attribution_pct) : a.default;
  if (!Number.isFinite(attribution) || attribution < a.min || attribution > a.max) errors.attribution_pct = `"${a.label}" must be a number between ${a.min} and ${a.max}.`;
  // C24 (P247): "tune values from the data Inspire processed" (default on). Off: a data ask is priced once from its generic estimate, not from the counted records.
  const tuned = !(answers && answers.tune_from_data === false);
  const parts = [];
  for (const d of drivers) {
    const mine = given[d.id] && typeof given[d.id] === 'object' ? given[d.id] : {};
    if (!(mine.on === undefined ? d.on : mine.on === true)) continue;
    const typed = mine.inputs && typeof mine.inputs === 'object' ? mine.inputs : {};
    const fixed = {};
    const shown = [];
    for (const ask of d.asks) {
      if (ask.source === 'data' && tuned) continue;
      const raw = typed[ask.id] !== undefined && typed[ask.id] !== null && typed[ask.id] !== '' ? typed[ask.id] : (ask.source === 'data' ? DEFAULTS[ask.id] : ask.default);
      const n = typeof raw === 'number' ? raw : Number(raw);
      if (!Number.isFinite(n) || n < 0) errors[d.id] = `${d.label}: "${ask.label}" must be a number of 0 or more.`;
      else if (ask.kind === 'pct' && n > 100) errors[d.id] = `${d.label}: "${ask.label}" must be between 0 and 100.`;
      fixed[ask.id] = n;
    }
    if (errors[d.id]) continue;
    const dataAsks = tuned ? dataAsksOf(d) : [];
    const base = round2(VDC.amountOverGroups(d.id, fixed, dataAsks, groups));
    const mineRows = adjustments.filter((r) => r.to === d.id);
    const amount = mineRows.length ? round2(applyRows(base, mineRows)) : base;
    parts.push({ id: d.id, label: d.label, verb: d.verb || VERBS[d.id], amount, ...(mineRows.length ? { base_amount: base } : {}), per_group: dataAsks.length > 0,
      inputs: d.asks.map((ask) => ({ id: ask.id, label: ask.label, kind: ask.kind, source: tuned ? ask.source : 'estimate',
        value: ask.source === 'data' && tuned ? round2(VDC.dataFigure(ask, groups, ((plan.metrics || []).find((m) => m.id === ask.metric) || {}).agg)) : fixed[ask.id],
        ...(plan.facts ? basisOf(ask, tuned, plan) : {}) })) });
  }
  // FX-97: market and customer factors move the revenue part only (after the credit share); a plan with no revenue kind on ignores them.
  const revenue = parts.filter(isRevenuePart).reduce((s, p) => s + p.amount, 0);
  const effects = revenue > 0 ? factorEffects(plan, answers, errors) : [];
  if (Object.keys(errors).length) return { errors };
  const sum = parts.reduce((s, p) => s + p.amount, 0);
  const largest = parts.reduce((best, p) => (!best || p.amount > best.amount ? p : best), null);
  const before = round2((sum * attribution) / 100);
  const revenueShare = (revenue * attribution) / 100;
  let total = before;
  for (const e of effects) {
    const amount = round2((revenueShare * e.pct) / 100);
    total = round2(total + amount);
    parts.push({ id: e.id, label: e.label, pct: e.pct, amount, per_group: false, inputs: [] });
  }
  const applied = adjustments.filter((r) => r.to === 'total' || parts.some((p) => p.id === r.to));
  const totalRows = applied.filter((r) => r.to === 'total');
  if (totalRows.length) total = round2(applyRows(total, totalRows));
  // REQ-654: no yearly value passes the hard cap or the business revenue the user gave; the parts shrink in step so they still add up.
  const rate = currency === 'USD' ? 1 : VP.AVERAGE_PER_USD[currency];
  const limit = Math.min(MAX_YEARLY_USD * (Number.isFinite(rate) && rate > 0 ? rate : 1), Number(plan && plan.business_revenue) > 0 ? Number(plan.business_revenue) : Infinity);
  const capped = total > limit;
  let k = 1;
  if (capped) {
    k = limit / total;
    for (const p of parts) p.amount = round2(p.amount * k);
    total = round2(limit);
  }
  const calculated = Boolean(answers && answers.calculated);
  const grouping = (plan.groupings || []).find((g) => g.column === plan.grouping);
  const yearly = {
    verb: largest ? largest.verb : 'VALUE AT STAKE', period: VY.PERIOD, estimated: !calculated, calculated, currency,
    total: { unit: currency, amount: total }, capped,
    parts,
    groups: { grouping_label: grouping ? grouping.label : '', covered: groups.length, of: allGroups.length },
    case_noun: plan.case_noun || 'record', attribution_pct: attribution, tuned_from_data: tuned,
  };
  if (applied.length) {
    // a kind row moves the total by the credit share of its change (and the revenue factors, for the revenue part)
    const factorShare = 1 + effects.reduce((s, e) => s + e.pct, 0) / 100;
    const share = (r) => (r.to === 'total' ? 1 : (attribution / 100) * (isRevenuePart(parts.find((p) => p.id === r.to)) ? factorShare : 1));
    yearly.adjustments = applied.map(({ id, name, how, dir, value, to, why, delta }) => ({ id, name, how, dir, value, to, why, amount: round2(delta * share({ to }) * k) }));
    yearly.before_adjustments = yearlyOf(plan, { ...answers, adjustments: [] }).yearly.total.amount;
  }
  return { yearly: { ...yearly, check: VP.checkOf(yearly) } };
}

// REQ-472: the plan with every money estimate input of the ON drivers scaled so its default yearly lands on `target` (the plan carries its groups).
// Drivers with no money estimate input (priced from the data) stay as they are. Null when the plan has no value to scale or no way to reach the target.
function scaleToTarget(plan, target, currency = 'USD') {
  const got = yearlyOf(plan, { currency });
  if (!got.yearly || !(target > 0)) return null;
  const attribution = got.yearly.attribution_pct;
  const scalable = (d) => d.on && d.asks.some((a) => a.source === 'estimate' && a.kind === 'money');
  const ids = new Set(plan.drivers.filter(scalable).map((d) => d.id));
  const parts = got.yearly.parts.filter((p) => !isFactorPart(p));
  const movable = parts.filter((p) => ids.has(p.id)).reduce((s, p) => s + p.amount, 0);
  const fixed = parts.filter((p) => !ids.has(p.id)).reduce((s, p) => s + p.amount, 0);
  const factor = movable > 0 && attribution > 0 ? ((target * 100) / attribution - fixed) / movable : 0;
  if (!(factor > 0)) return null;
  const drivers = plan.drivers.map((d) => (ids.has(d.id)
    ? { ...d, asks: d.asks.map((a) => (a.source === 'estimate' && a.kind === 'money' ? { ...a, default: Math.round(a.default * factor * 10000) / 10000, assumed: true, why: `scaled to the expected range, not read from the data (${ASSUMED})` } : a)) }
    : d));
  return { ...plan, drivers };
}

// The count behind C5 `stale`: records per year of the table under the plan's filter, and the days its date column covers.
function currentCountSql(GP, scopes, plan) {
  const b = binder();
  return GP.statement(scopes, (ctx) => {
    const f = plan.case_filter;
    const from = GP.previewFrom(plan.table, ctx, [plan.date_column, f && f.column, ...VS.scopeColumns(plan.scope)].filter(Boolean));
    const where = whereOf(f, b, plan.date_column, plan.scope, plan.date_text === true);
    if (!plan.date_column) return `SELECT COUNT(*) AS records, ${Math.max(1, Math.round(Number(plan.period_days)) || VY.ASSUMED_DAYS)} AS days FROM ${from}${where}`;
    const d = VY.dateRead(quote(plan.date_column), plan.date_text === true);
    // RC11-C-03: the days are what the whole table covers, not what the filtered rows span: a filter that keeps a few rows would scale them over a day or a decade.
    const span = `DATEDIFF(MAX(${d}), MIN(${d})) + 1`;
    const days = f ? `(SELECT ${span} FROM ${from}${whereOf(null, binder(), plan.date_column, plan.scope, plan.date_text === true)})` : span;
    return `SELECT COUNT(*) AS records, ${days} AS days FROM ${from}${where}`;
  }, b.parameters);
}

// True when the records per year now differ from the saved plan's by more than 10%.
function isStale(plan, row) {
  const now = VY.extrapolate({ amount: Number(row && row.records), sampled: 1, eligible: 1, days: Number(row && row.days) });
  if (now === null) return false;
  const saved = (plan.groups || []).reduce((s, g) => s + (Number(g.records_per_year) || 0), 0);
  return saved === 0 ? now > 0 : Math.abs(now - saved) / saved > 0.1;
}

module.exports = { PLAN_BASIS, currentCountSql, isStale, planMessages, planFrom, fallbackPlan, defaultPlanOf, withKindOn, groupedSql, groupsFrom, yearlyOf, scaleToTarget, MAX_YEARLY_USD, GROUP_MIN_RECORDS, GROUP_MAX_GROUPS, DISCLAIMER };
