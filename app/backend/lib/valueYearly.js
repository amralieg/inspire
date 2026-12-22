// REQ-432: a value measured on some records, as a value per year for every eligible record. The one extrapolation both the measured
// path (GET /api/inspire/value/yearly) and the Calculate path (POST /api/inspire/value/estimate) use.
const PERIOD = 'Per Year';
const DAYS_IN_YEAR = 365;
// RC7-B-03: the period assumed for a table with no date column: one year, said so in the plan (period_assumed).
const ASSUMED_DAYS = DAYS_IN_YEAR;

const numberOf = (v) => (v === null || v === undefined || v === '' || typeof v === 'boolean' ? NaN : Number(v));

// amount measured on `sampled` records, scaled to `eligible` records, then from the `days` the data covers to a year. Null when any of
// the four is missing or not positive, so "not measured" is never shown as 0.
function extrapolate({ amount, sampled, eligible, days }) {
  const [a, s, e, d] = [amount, sampled, eligible, days].map(numberOf);
  if (![a, s, e, d].every(Number.isFinite) || s <= 0 || e <= 0 || d <= 0) return null;
  return (a / s) * e * (DAYS_IN_YEAR / d);
}

const VERBS = { increase: 'INCREASE', decrease: 'REDUCE', maintain: 'PROTECT' };
const RULE_VERBS = { losses: 'REDUCE LOSS', gains: 'INCREASE GAIN', net: 'NET VALUE' };

// The small-caps verb phrase: the KPI's direction and name (INCREASE REVENUE), the unit for time (SAVE HOURS), else the money rule.
function valueVerb({ kind, unit, direction, name, rule } = {}) {
  const upper = (text) => String(text || '').replace(/[_\s]+/g, ' ').trim().toUpperCase();
  if (kind === 'time' && unit) return `SAVE ${upper(unit)}`;
  const verb = VERBS[String(direction || '').toLowerCase()] || '';
  if (upper(name)) return verb ? `${verb} ${upper(name)}` : upper(name);
  if (RULE_VERBS[rule]) return RULE_VERBS[rule];
  return kind === 'count' && unit ? `${verb || 'REDUCE'} ${upper(unit)}` : 'VALUE AT STAKE';
}

// entries: [{kind, unit, amount}] measured on `sampled` records. Each entry scales on its own, so money stays per currency and unit.
function yearlyOf({ entries, sampled, eligible, days, kpi = null, rule }) {
  const scaled = (Array.isArray(entries) ? entries : []).map((e) => {
    const amount = e ? extrapolate({ amount: e.amount, sampled, eligible, days }) : null;
    return amount === null ? null : { kind: e.kind, unit: e.unit, amount };
  }).filter(Boolean);
  if (!scaled.length) return null;
  const first = scaled[0];
  return {
    verb: valueVerb({ kind: first.kind, unit: first.unit, direction: kpi && kpi.direction, name: kpi && kpi.name, rule }),
    period: PERIOD,
    estimated: true,
    entries: scaled,
    basis: { sampled_records: Number(sampled), eligible_records: Number(eligible), days: Number(days) },
  };
}

// The date columns of a table, the one detector for the single-case dialog and the bulk run: DATE and TIMESTAMP columns first, then a STRING
// column named like a date (a date kept as text).
const NAMED_DATE = /date|time|_at$|created/i;
function dateColumnsOf(columns) {
  const all = columns || [];
  const typed = all.filter((c) => /^(date|timestamp)/i.test(String(c.data_type || '')));
  const text = all.filter((c) => /^string/i.test(String(c.data_type || '')) && /date|timestamp|_at$/i.test(String(c.column_name)));
  return [...typed, ...text];
}

// The column that says how many days the data covers: the first one named like a date, else the first.
function dateColumnOf(columns) {
  const typed = dateColumnsOf(columns).filter((c) => !/^string/i.test(String(c.data_type || '')));
  const text = dateColumnsOf(columns).filter((c) => /^string/i.test(String(c.data_type || '')));
  const named = typed.find((c) => NAMED_DATE.test(String(c.column_name)));
  return String((named || typed[0] || text[0] || {}).column_name || '');
}

// RC6-B-08: a date kept as text is read through a safe parse in every SQL that uses it: a value that does not parse is NULL, so the row is
// ignored, never a SQL error. A DATE or TIMESTAMP column is read as it is.
const isTextDate = (columns, name) => (columns || []).some((c) => String(c.column_name) === String(name) && /^string/i.test(String(c.data_type || '')));
const dateRead = (quoted, text) => (text ? `TRY_CAST(${quoted} AS TIMESTAMP)` : quoted);

// c25_nodate: the span to scale to a year when the table gives no usable date: the period the person gave (1..36500 days), else one assumed year.
function periodOf(given) {
  const days = Math.round(Number(given));
  const ok = days > 0 && days <= 36500;
  return { days: ok ? days : ASSUMED_DAYS, assumed: !ok };
}

// REQ-558: the days a table's dates cover, or, when it has none that parse, the period the person gave or one assumed year.
const daysOrPeriod = (days, given) => (Number(days) > 0 ? Number(days) : periodOf(given).days);

// The reason a table is skipped for a year-scaled value: its name and the columns that were checked.
function noDateReason(table, columns, doing) {
  const names = (columns || []).map((c) => String(c.column_name)).slice(0, 12);
  return `${table || 'The table'} has no date column to ${doing} to a year (columns checked: ${names.length ? names.join(', ') : 'none'}), so go/inspire cannot work out a value per year.`;
}

module.exports = { PERIOD, ASSUMED_DAYS, extrapolate, valueVerb, yearlyOf, dateColumnOf, dateColumnsOf, isTextDate, dateRead, noDateReason, periodOf, daysOrPeriod };
