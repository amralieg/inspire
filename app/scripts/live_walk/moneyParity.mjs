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
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
const FACTS = dirname(fileURLToPath(new URL('../../agent/agent/app_shell/server/shell_facts.py', import.meta.url)));
const RULE = `
import json, sys
sys.path.insert(0, sys.argv[1])
import shell_facts as f
a = json.loads(sys.argv[2])
q = lambda c: f.quote(c)
ds = "d"
page = {"datasets": [{"name": ds, "sql": ""}], "filters": [{"id": "as_of", "type": "date_range", "grain": "month", "columns": {ds: a["date"]}}],
        "money": {"currency": "per_currency", "window": {"periods": int(a["months"])}}}
if a.get("currency"):
    page["filters"].append({"id": f.CURRENCY_FILTER, "type": "select", "columns": {ds: a["currency"]}})
if a.get("anchor"):
    page[f.DEFAULT_RANGE] = {"as_of": {"high": a["anchor"]}}
if a["op"] == "anchor":
    print("SELECT CAST(MAX(" + f.read_date(q(a["date"])) + ") AS STRING) FROM " + f.table_name(a["table"]))
else:
    src = f.money_source(page, ds, "SELECT * FROM " + f.table_name(a["table"]))
    cur = q(a["currency"]) if a.get("currency") else "''"
    print("SELECT " + cur + " AS currency, SUM(" + q(a["amount"]) + ") AS value FROM (" + src + ") AS d" + (" GROUP BY " + cur if a.get("currency") else "") + " ORDER BY 1")
`;
function rule(op, { table, amount, currency, date, months = 12, anchor }) {
  const r = spawnSync('python3', ['-I', '-c', RULE, FACTS, JSON.stringify({ op, table, amount, currency, date, months, anchor })], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`the App's money rule failed: ${r.stderr.trim().split('\n').pop()}`);
  return r.stdout.trim();
}
// The App's rule, from the App's own shell_facts.money_source: dated rows of closed periods in the window, counted back from the data's last date (anchor).
export const moneySql = (spec) => rule('sql', spec);
export const dataEndSql = (spec) => rule('anchor', spec);
export async function moneyFigure(readRows, spec) {
  const anchor = ((await readRows(dataEndSql(spec)))[0] || [])[0] || undefined;
  return (await readRows(moneySql({ ...spec, anchor }))).map(([currency, value]) => ({ currency, value: Number(value) }));
}
