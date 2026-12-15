// REQ-189 pure helpers (no browser, no network): read run ids and App URLs out of API bodies, judge a Genie answer and a vibe change.
// First value found under any of the keys, searched breadth-first through objects and arrays.
export function findKey(obj, keys) {
  const queue = [obj];
  while (queue.length) {
    const cur = queue.shift();
    if (!cur || typeof cur !== 'object') continue;
    for (const k of keys) if (cur[k] !== undefined && cur[k] !== null && cur[k] !== '') return cur[k];
    queue.push(...(Array.isArray(cur) ? cur : Object.values(cur)));
  }
  return null;
}
// The build run id of POST /api/inspire/implement/submit; null when the body has none (a waiting_for_access answer has no run).
export function runIdFromSubmit(body) {
  const v = findKey(body, ['run_id', 'job_run_id']);
  return v === null ? null : String(v);
}
// The generated App URL of the latest build of one use case in /api/inspire/implement/history; null until a build published it.
export function appUrlFromHistory(body, useCaseId) {
  const rows = [].concat(body?.latest || [], body?.history || []).filter((r) => r && (!useCaseId || String(r.use_case_id) === String(useCaseId)));
  for (const r of rows) if (typeof r.app_url === 'string' && /^https?:\/\//.test(r.app_url)) return r.app_url;
  return null;
}
// A Genie answer: the page text grew past what it was when the question was sent and holds no error text.
export const ANSWER_ERR = /(Traceback|Something went wrong|Internal Server Error|could not|couldn.t|failed|error)/i;
// The waiting card ("Reading your question... 6 s so far: answers usually take 20 to 90 seconds") grows the text too but is not an answer.
export const ANSWER_PENDING = /(Reading your question|so far: answers usually take|answers usually take \d+ to \d+ seconds)/i;
export function genieAnswered(before, after, question) {
  const added = after.split(before).join('').replace(question, '').trim();
  return added.length >= 20 && !ANSWER_ERR.test(added) && !ANSWER_PENDING.test(added);
}
// A vibe change shows when its marker word is on the rebuilt page and was not there before.
export function vibeShows(before, after, marker) {
  const m = String(marker).toLowerCase();
  return !before.toLowerCase().includes(m) && after.toLowerCase().includes(m);
}
// The build run id from /api/inspire/implement/history once the submit answered "starting": the latest row created at or after the click.
export function runIdFromHistory(body, sinceIso, useCaseId) {
  const t0 = Date.parse(sinceIso);
  const rows = (body?.latest || []).filter((r) => r && (!useCaseId || String(r.use_case_id) === String(useCaseId)) && Date.parse(r.created_at || '') >= t0);
  rows.sort((x, y) => Date.parse(y.created_at) - Date.parse(x.created_at));
  for (const r of rows) { const v = findKey(r, ['run_id', 'job_run_id', 'notebook_run_id']); if (v !== null) return String(v); }
  return null;
}
