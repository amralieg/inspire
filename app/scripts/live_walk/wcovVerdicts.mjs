export const BAR_MS = 3000;
const RUN_ID = /(?:session_id=|session=|\/sessions?\/|\/runs?\/)([\w-]+)/;
export const runIdIn = (url) => (RUN_ID.exec(String(url || '')) || [])[1] || '';
const idKey = (i) => { try { return BigInt(String(i)); } catch { return -1n; } };
const runOf = (r) => (r && typeof r === 'object' ? { id: String(r.id ?? r.session_id ?? ''), at: Date.parse(r.created ?? r.create_at ?? '') } : { id: String(r ?? ''), at: NaN });
export function olderRunPick(runs) {
  const seen = new Set(); const all = (runs || []).map(runOf).filter((r) => r.id && !seen.has(r.id) && seen.add(r.id));
  const timed = all.length > 0 && all.every((r) => Number.isFinite(r.at));
  const u = all.sort((x, y) => (timed ? y.at - x.at : idKey(y.id) > idKey(x.id) ? 1 : idKey(y.id) < idKey(x.id) ? -1 : 0)).map((r) => r.id);
  if (u.length < 2) return { verdict: 'UNPROVEN', detail: `only ${u.length} run in the workspace, so no older run to open`, newest: u[0] || '' };
  return { newest: u[0], shown: u[1] };
}
export function downloadRunVerdict({ shown, newest, urls, names }) {
  const ids = [...new Set((urls || []).map(runIdIn).filter(Boolean))];
  if (!shown) return { verdict: 'UNPROVEN', detail: 'no run on screen' };
  if (newest && String(newest) === String(shown)) return { verdict: 'UNPROVEN', detail: 'the run on screen is the newest run' };
  const hit = newest && [...ids, ...(names || []).map(String)].some((x) => x === String(newest) || (x.length > 5 && x.includes(String(newest))));
  if (hit) return { verdict: 'FAIL', detail: `run ${shown} is on screen but the download names the newest run ${newest}` };
  if (!ids.length) return { verdict: 'UNPROVEN', detail: 'the download request carries no run id' };
  return ids.every((i) => i === String(shown)) ? { verdict: 'PASS', detail: `download asks for run ${shown}` } : { verdict: 'FAIL', detail: `run ${shown} is on screen but the download asks for ${ids.join(',')}` };
}
export function appUrlFromBuild(body, flagUrl) {
  const hit = (v) => (/^https:\/\/[\w.-]+\.databricksapps\.com\/?/.exec(String(v || '')) || [])[0] || '';
  const walk = (o) => { if (!o || typeof o !== 'object') return ''; for (const [k, v] of Object.entries(o)) { if (/^app_?url$/i.test(k) && hit(v)) return hit(v); const r = walk(v); if (r) return r; } return ''; };
  let j = body; if (typeof body === 'string') { try { j = JSON.parse(body); } catch { j = null; } }
  return String(flagUrl || '').replace(/\/$/, '') || walk(j).replace(/\/$/, '');
}
export const DOC_DOWNLOAD_SEL = 'button[aria-label^="Download "]:not([aria-haspopup])';
export const VALUE_READY_SEL = '[role=dialog] [data-wizard-body], [role=dialog][data-value-edit-panel]';
const appHost = (v) => (/^https:\/\/[\w.-]+\.databricksapps\.com\/?/.exec(String(v || '')) || [])[0] || '';
const asJson = (body) => { if (typeof body !== 'string') return body; try { return JSON.parse(body); } catch { return null; } };
export function startedRunsOf(body) {
  const j = asJson(body);
  return (Array.isArray(j?.runs) ? j.runs : []).filter((r) => r && r.run_id).map((r) => ({ use_case_id: String(r.use_case_id ?? ''), run_id: String(r.run_id) }));
}
export function buildAppUrlOf(body, started) {
  const j = asJson(body); if (!j || typeof j !== 'object' || !(started || []).length) return '';
  const rows = [j.latest, ...(Array.isArray(j.history) ? j.history : []), j].filter((r) => r && typeof r === 'object');
  const own = rows.find((r) => started.some((s) => String(r.implement_run_id ?? '') === s.run_id && (!s.use_case_id || r.use_case_id == null || String(r.use_case_id) === s.use_case_id)) && appHost(r.app_url));
  return own ? appHost(own.app_url).replace(/\/$/, '') : '';
}
export const VALUE_LOADING_SEL = '[role=dialog] [data-wizard-loading], [role=dialog] [data-value-loading]';
export function appInfoVerdict({ status, isObject, head }) {
  if (status !== 200) return { verdict: 'FAIL', detail: `GET /api/app answered HTTP ${status}: ${String(head || '').slice(0, 100)}` };
  return isObject ? { verdict: 'PASS', detail: 'GET /api/app answered 200 with a JSON object' } : { verdict: 'FAIL', detail: `GET /api/app body is not a JSON object: ${String(head || '').slice(0, 100)}` };
}
export function barVerdict(label, ms, bar = BAR_MS) {
  if (!Number.isFinite(ms) || ms < 0) return { verdict: 'FAIL', detail: `${label}: no timing measured` };
  return ms < bar ? { verdict: 'PASS', detail: `${label} ${ms} ms under ${bar} ms` } : { verdict: 'FAIL', detail: `${label} ${ms} ms is not under ${bar} ms` };
}
export const toRow = ({ verdict, detail }) => (verdict === 'PASS' ? { rag: 'PASS', detail } : verdict === 'UNPROVEN' ? { rag: 'AMBER', detail } : { error: detail });

const STRATEGY_PLACEHOLDER = /\b(TODO|TBD|lorem|undefined|NaN|null)\b|\{\{.*?\}\}/i;
const squash = (s) => String(s || '').replace(/\s+/g, ' ').toLowerCase();
export function verdictStrategyDoc(text, useCaseNames) {
  const t = String(text || ''); const flat = squash(t); const names = [...new Set((useCaseNames || []).map(squash).filter(Boolean))];
  const need = Math.min(3, names.length); const found = names.filter((n) => flat.includes(n)).length;
  const bad = [];
  if (t.length <= 500) bad.push(`text is ${t.length} chars (needs over 500)`);
  if (found < need) bad.push(`only ${found} of ${need} required use case names found`);
  const ph = STRATEGY_PLACEHOLDER.exec(t); if (ph) bad.push(`placeholder text "${ph[0]}"`);
  if (/genie code/i.test(t)) bad.push('contains "Genie Code"');
  return { rag: bad.length ? 'FAIL' : 'PASS', error: bad.length ? `strategy doc content: ${bad.join('; ')}` : undefined };
}
