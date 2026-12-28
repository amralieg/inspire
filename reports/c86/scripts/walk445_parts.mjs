// REQ-445 walk: the pure parts (arguments, selectors, number reading) so a unit test can run them without a browser.
export const LABELS = {
  build: 'Build MVP', buildNow: 'Build with these choices', buildIt: 'All Good, Build it Now', next: 'Next',
  openApp: 'Open App', uninstall: 'Uninstall this use case', genieWord: /genie|ask/i,
};
export const PHASES = ['build', 'post'];
export const ROW_ORDER = ['R01', 'R03', 'R04', 'R02']; // uninstall (R02) runs last: it removes the App the other rows read

// --phase build|post --session ID [--uc TITLE] [--vp desktop|laptop] [--value-sql "SELECT ..."] [--warehouse ID]
export function parseWalkArgs(a) {
  const phase = a.phase || 'build';
  if (!PHASES.includes(phase)) throw new Error(`--phase must be one of ${PHASES.join(', ')}`);
  if (!a.session) throw new Error('--session required');
  if (!a.out) throw new Error('--out required');
  const vp = a.vp || 'desktop';
  if (!['desktop', 'laptop'].includes(vp)) throw new Error('--vp must be desktop or laptop');
  if (a['value-sql'] && !a.warehouse) throw new Error('--value-sql needs --warehouse');
  return { phase, session: String(a.session), uc: a.uc || '', vp, out: a.out, valueSql: a['value-sql'] || '', keep: !!a.keep, warehouse: a.warehouse || '' };
}
export const reviewHash = (session) => `#/review/${session}`;
export const buildHash = (session, uc = '') => `#/build/${session}${uc ? '/' + uc : ''}`;
// the Build MVP button inside the card of one use case (the card holds that use case's checkbox)
export const cardSelector = (title) => ({ checkbox: `Select ${title}`, button: new RegExp(LABELS.build) });
export const confirmName = (name) => new RegExp(`^Uninstall ${String(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
// first number in a value text such as "$1,250,000 per year" -> 1250000; null when none
export function firstNumber(text) {
  const m = /-?\d[\d,]*(?:\.\d+)?/.exec(String(text || ''));
  return m ? Number(m[0].replace(/,/g, '')) : null;
}
// the shown value and the SQL value agree when within the relative tolerance (default 1%)
export function sameValue(shown, sql, tol = 0.01) {
  if (shown === null || sql === null || Number.isNaN(shown) || Number.isNaN(sql)) return false;
  return Math.abs(shown - sql) <= Math.abs(sql) * tol;
}
// one result line "<id> PASS|FAIL|BLOCKED <evidence>"
export const resultLine = (id, rag, evidence) => `${id} ${rag} ${String(evidence).replace(/\s+/g, ' ').slice(0, 300)}`;
// the use case id the confirm dialog asks to type ("Type AI024UC002 to confirm"); '' when the dialog names none
export const confirmId = (text) => (/Type\s+([A-Za-z0-9_-]+)\s+to confirm/i.exec(String(text || '')) || [])[1] || '';
// a generated App that answers an HTTP error page instead of its screens
export const appDown = (text) => /\b(HTTP\s*)?(500|502|503)\b.*(error|unavailable)|internal server error|app (is )?(not running|unavailable)/i.test(String(text || '').slice(0, 800));
