// REQ-078 walk helper: choose a finished run from GET /api/inspire/sessions. The list carries processing_status, completed_percent and completed_on.
export const isFinished = (s) => {
  const st = String(s.processing_status || s.status || s.state || '');
  if (/fail|error|cancel/i.test(st)) return false;
  return /complete|finish|success|done|ready/i.test(st) || Number(s.completed_percent) >= 100 || Boolean(s.completed_on);
};
export const finishedSessions = (list) => (Array.isArray(list) ? list : []).filter(isFinished).map((s) => String(s.session_id));
