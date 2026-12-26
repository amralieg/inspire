export const BAR_MS = 3000;
const RUN_ID = /(?:session_id=|session=|\/sessions?\/|\/runs?\/)([\w-]+)/;
export const runIdIn = (url) => (RUN_ID.exec(String(url || '')) || [])[1] || '';
export function downloadRunVerdict({ shown, urls }) {
  const ids = [...new Set((urls || []).map(runIdIn).filter(Boolean))];
  if (!shown) return { verdict: 'UNPROVEN', detail: 'no run on screen' };
  if (!ids.length) return { verdict: 'UNPROVEN', detail: 'the download request carries no run id' };
  return ids.every((i) => i === String(shown)) ? { verdict: 'PASS', detail: `download asks for run ${shown}` } : { verdict: 'FAIL', detail: `run ${shown} is on screen but the download asks for ${ids.join(',')}` };
}
export function appInfoVerdict({ status, isObject, head }) {
  if (status !== 200) return { verdict: 'FAIL', detail: `GET /api/app answered HTTP ${status}: ${String(head || '').slice(0, 100)}` };
  return isObject ? { verdict: 'PASS', detail: 'GET /api/app answered 200 with a JSON object' } : { verdict: 'FAIL', detail: `GET /api/app body is not a JSON object: ${String(head || '').slice(0, 100)}` };
}
export function barVerdict(label, ms, bar = BAR_MS) {
  if (!Number.isFinite(ms) || ms < 0) return { verdict: 'FAIL', detail: `${label}: no timing measured` };
  return ms < bar ? { verdict: 'PASS', detail: `${label} ${ms} ms under ${bar} ms` } : { verdict: 'FAIL', detail: `${label} ${ms} ms is not under ${bar} ms` };
}
export const toRow = ({ verdict, detail }) => (verdict === 'PASS' ? { rag: 'PASS', detail } : verdict === 'UNPROVEN' ? { rag: 'AMBER', detail } : { error: detail });
