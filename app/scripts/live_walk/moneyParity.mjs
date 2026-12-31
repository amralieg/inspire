// REQ-067: pure helpers for the money parity walk. The App's money KPI text is read per currency and compared with the SQL figure.
const SCALE = { K: 1e3, M: 1e6, B: 1e9, T: 1e12 };
const SYMBOL = { '$': 'USD', '€': 'EUR', '£': 'GBP', '¥': 'JPY' };
const NUM = '(\\d[\\d,]*(?:\\.\\d+)?)\\s*([KMBT])?';
// "USD 1.2M · EUR 340K", "$1,234.50", "1.2M USD": every amount with its currency code ('' when the text names none).
export function parseMoney(text = '') {
  const out = []; const seen = new Set();
  const add = (cur, n, s, at) => { if (seen.has(at)) return; seen.add(at); out.push({ currency: cur, value: parseFloat(n.replace(/,/g, '')) * (SCALE[s] || 1), compact: !!s }); };
  for (const m of text.matchAll(new RegExp(`\\b([A-Z]{3})\\s*${NUM}`, 'g'))) add(m[1], m[2], m[3], m.index + m[0].indexOf(m[2]));
  for (const m of text.matchAll(new RegExp(`${NUM}\\s*([A-Z]{3})\\b`, 'g'))) add(m[3], m[1], m[2], m.index);
  for (const m of text.matchAll(new RegExp(`([$€£¥])\\s*${NUM}`, 'g'))) add(SYMBOL[m[1]], m[2], m[3], m.index + m[0].indexOf(m[2]));
  for (const m of text.matchAll(new RegExp(`(?<![A-Za-z$€£¥\\d.,])${NUM}(?![\\d]*\\s*[A-Z]{3})`, 'g'))) if (!seen.has(m.index)) add('', m[1], m[2], m.index);
  return out;
}
// sqlRows: [{currency, value}] one per currency. Verdict: one shown figure per SQL currency, none unlabelled, each equal within the display rounding.
export function compareMoney(shownText, sqlRows) {
  const shown = parseMoney(shownText); const problems = [];
  const want = new Map(sqlRows.map((r) => [String(r.currency || ''), Number(r.value)]));
  if (!shown.length) problems.push(`no money figure in the KPI text "${shownText.slice(0, 80)}"`);
  if (want.size > 1 && shown.some((s) => !s.currency)) problems.push('a figure without a currency while the data has several currencies (currencies mixed)');
  const codes = shown.map((s) => s.currency).filter(Boolean);
  if (new Set(codes).size !== codes.length) problems.push(`a currency shows twice: ${codes.join(',')}`);
  if (want.size > 1 && shown.length < want.size) problems.push(`one total shown for ${want.size} currencies (${[...want.keys()].join(',')})`);
  for (const [cur, v] of want) {
    const s = shown.find((x) => x.currency === cur) || (want.size === 1 && shown.length === 1 ? shown[0] : null);
    if (!s) { problems.push(`no figure shown for ${cur}`); continue; }
    const tol = s.compact ? 0.01 : 0.0005; // compact text rounds to 2-3 digits
    if (Math.abs(s.value - v) > Math.abs(v) * tol + 0.5) problems.push(`${cur}: App shows ${s.value}, SQL gives ${v}`);
  }
  for (const s of shown) if (s.currency && !want.has(s.currency)) problems.push(`App shows ${s.currency}, SQL has no such currency`);
  return { ok: !problems.length, problems };
}
// The App's rule: closed periods of the last N months, rows with no date never count, one total per currency.
export function moneySql({ table, amount, currency, date, months = 12 }) {
  const id = (s) => '`' + String(s).replace(/`/g, '') + '`';
  const t = String(table).split('.').map(id).join('.');
  const cur = currency ? id(currency) : "''";
  return `SELECT ${cur} AS currency, SUM(${id(amount)}) AS value FROM ${t} WHERE ${id(date)} IS NOT NULL AND ${id(date)} >= add_months(date_trunc('month', current_date()), -${Number(months)}) AND ${id(date)} < date_trunc('month', current_date())${currency ? ` GROUP BY ${cur}` : ''} ORDER BY 1`;
}
