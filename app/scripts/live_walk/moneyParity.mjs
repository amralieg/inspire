// REQ-067: pure helpers for the money parity walk. The App's money KPI text is read per currency and compared with the SQL figure.
const SCALE = { K: 1e3, M: 1e6, B: 1e9, T: 1e12 };
const SYMBOL = { '$': 'USD', '€': 'EUR', '£': 'GBP', '¥': 'JPY' };
const NUM = '(\\d[\\d,]*(?:\\.\\d+)?)\\s*([KMBT])?';
// "USD 1.2M · EUR 340K", "$1,234.50", "1.2M USD": every amount with its currency code ('' when the text names none).
export function parseMoney(text = '') {
  const out = []; const seen = new Set();
  const add = (cur, n, s, at) => { if (seen.has(at)) return; seen.add(at); out.push({ currency: cur, value: parseFloat(n.replace(/,/g, '')) * (SCALE[s] || 1), compact: !!s, half: 0.5 * Math.pow(10, -((n.split('.')[1] || '').length)) * (SCALE[s] || 1) }); };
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
    if (Math.abs(s.value - v) > Math.max(Math.abs(v) * tol, s.half) + 0.5) problems.push(`${cur}: App shows ${s.value}, SQL gives ${v}`);
  }
  for (const s of shown) if (s.currency && !want.has(s.currency)) problems.push(`App shows ${s.currency}, SQL has no such currency`);
  return { ok: !problems.length, problems };
}
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
const [FACTS] = [new URL('../../agent/agent/app_shell/server/shell_facts.py', import.meta.url), new URL('../../agent/agent/app_shell/server/shell_sql.py', import.meta.url),
  new URL('../../agent/agent/app_shell/server/shell_redact.py', import.meta.url)].map((u) => dirname(fileURLToPath(u)));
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
const KPI = `
import json, re, sys
sys.path.insert(0, sys.argv[1])
import shell_sql as s
page = json.load(sys.stdin)
bounds = {i: (r.get("low"), r.get("high")) for i, r in (page.get(s.shell_facts.DEFAULT_RANGE) or {}).items() if isinstance(r, dict)}
sql, params = s.kpi_query(page, sys.argv[2], s.default_values(page, bounds))
typed = {p["name"]: (p["type"] + " " if p["type"] != "STRING" else "") + s.sql_text(p["value"]) for p in params}
print(re.sub(r":(p\\d+)\\b", lambda m: typed[m.group(1)], sql))
`;
// The KPI's own definition from the App's stored page: its dataset, expression and the page's default filters, read through the App's kpi_query.
export function kpiSql(page, id) {
  const r = spawnSync('python3', ['-I', '-c', KPI, FACTS, id], { input: JSON.stringify(page), encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`the App's KPI query failed: ${r.stderr.trim().split('\n').pop()}`);
  return r.stdout.trim();
}
const norm = (t) => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase();
// get(path) reads the workspace REST API. The App's pages are the files of the source its live deployment runs.
export async function kpiSpec(get, appUrl, label) {
  const origin = new URL(appUrl).origin; let app; let token = '';
  do {
    const j = await get(`/api/2.0/apps${token ? `?page_token=${encodeURIComponent(token)}` : ''}`);
    app = (j.apps || []).find((x) => x.url && new URL(x.url).origin === origin); token = j.next_page_token || '';
  } while (!app && token);
  const src = app && (app.active_deployment?.source_code_path || app.default_source_code_path);
  if (!src) throw new Error(`no source for the App at ${origin}`);
  const files = (await get(`/api/2.0/workspace/list?path=${encodeURIComponent(`${src}/pages`)}`)).objects || [];
  for (const f of files.filter((o) => o.path.endsWith('.json'))) {
    const page = await get(`/api/2.0/workspace/export?direct_download=true&path=${encodeURIComponent(f.path)}`);
    const kpi = (page.kpis || []).find((k) => norm(k.label) === norm(label));
    if (kpi) return { page, kpi };
  }
  throw new Error(`no KPI labelled "${label}" in the App's pages under ${src}`);
}
export async function kpiFigure(readRows, page, kpi) {
  return (await readRows(kpiSql(page, kpi.id))).filter((r) => r[0] === 'now').map((r) => ({ currency: r.length > 2 ? r[1] : '', value: Number(r[r.length - 1]) }));
}
