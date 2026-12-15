// REQ-078 walk helper: choose a finished run from GET /api/inspire/sessions. The list carries processing_status, completed_percent and completed_on.
export const isFinished = (s) => {
  const st = String(s.processing_status || s.status || s.state || '');
  if (/fail|error|cancel/i.test(st)) return false;
  return /complete|finish|success|done|ready/i.test(st) || Number(s.completed_percent) >= 100 || Boolean(s.completed_on);
};
export const finishedSessions = (list) => (Array.isArray(list) ? list : []).filter(isFinished).map((s) => String(s.session_id));
// Build next renders only for a live MVP (BuildNext.jsx BuildNextStep: `if (!live || error) return null`; live = IMPLEMENT_DONE_STATUSES).
export const LIVE_STATUSES = ['ready', 'ready_with_warnings'];
// Every live use case across the runs, in order. "Build next on the same data" lists siblings that share tables with the live MVP, so a
// live MVP that shares none shows only the "Build another" nudge; the walk tries each live use case until the sibling card shows.
export const liveUseCases = (histories) => {
  const out = [];
  for (const [sid, body] of histories || []) {
    for (const row of body?.latest || []) if (LIVE_STATUSES.includes(String(row.status || ''))) out.push({ sid: String(sid), id: String(row.use_case_id) });
  }
  return out;
};
export const liveUseCase = (histories) => liveUseCases(histories)[0] || null;
// A row whose surface the App's data cannot show (no live MVP) is BLOCKED; any failure or console/network error is FAIL.
export const verdictOf = (r) => {
  if (r.failures.length || r.consoleErrors.length || r.pageErrors.length || r.badResponses.length) return 'FAIL';
  return r.blocked ? 'BLOCKED' : 'PASS';
};
