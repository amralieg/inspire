// REQ-445 walk: the pure parts (arguments, selectors, number reading) so a unit test can run them without a browser.
export const LABELS = {
  build: 'Build MVP', buildNow: 'Build with these choices', buildIt: 'All Good, Build it Now', next: 'Next',
  openApp: 'Open App', uninstall: 'Uninstall this use case', genieWord: /genie|ask/i,
};
export const PHASES = ['build', 'post'];
export const ROW_ORDER = ['R01', 'R03', 'R04', 'R02']; // uninstall (R02) runs last: it removes the App the other rows read

// --phase build|post --session ID [--uc TITLE] [--vp desktop|laptop] [--value-sql "SELECT ..."] [--warehouse ID] [--keep: skip R02 uninstall]
export function parseWalkArgs(a) {
  const phase = a.phase || 'build';
  if (!PHASES.includes(phase)) throw new Error(`--phase must be one of ${PHASES.join(', ')}`);
  if (!a.session) throw new Error('--session required');
  if (!a.out) throw new Error('--out required');
  const vp = a.vp || 'desktop';
  if (!['desktop', 'laptop'].includes(vp)) throw new Error('--vp must be desktop or laptop');
  if (a['value-sql'] && !a.warehouse) throw new Error('--value-sql needs --warehouse');
  return { phase, session: String(a.session), uc: a.uc || '', vp, out: a.out, valueSql: a['value-sql'] || '', warehouse: a.warehouse || '', ...(a.keep ? { keep: true } : {}) };
}
export const reviewHash = (session) => `#/review/${session}`;
export const buildHash = (session, uc = '') => `#/build/${session}${uc ? '/' + uc : ''}`;
// the Build MVP button inside the card of one use case (the card holds that use case's checkbox)
export const cardSelector = (title) => ({ checkbox: `Select ${title}`, button: new RegExp(LABELS.build) });
export const confirmName = (name) => new RegExp(`^Uninstall ${String(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
// the uninstall dialog asks to type the use case id ("Type AI007UC005 to confirm") before its button enables; null when absent
export const confirmId = (text) => (/Type\s+(\S+)\s+to confirm/.exec(String(text || '')) || [])[1] || null;
// the generated App's start-error page (C80-MVPAPP-500): rows that read the App are BLOCKED, not FAIL
export const appDown = (text) => /This App could not start|The App answered HTTP 5\d\d/.test(String(text || ''));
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
// R04: the per-use-case value is the Target KPI card of the chosen use case on the Build page (the review headline is the total of all use cases).
// The card lists Unit, Baseline, Latest, Target, Direction as label then value lines; the shown value is Latest, else Baseline.
export function kpiFact(cardText, label) {
  const lines = String(cardText || '').split('\n').map((l) => l.trim()).filter(Boolean);
  const at = lines.findIndex((l) => l.toLowerCase() === label.toLowerCase());
  return at >= 0 ? lines[at + 1] ?? null : null;
}
export function kpiShown(cardText) {
  for (const label of ['Latest', 'Baseline']) { const n = firstNumber(kpiFact(cardText, label)); if (n !== null) return { label, value: n }; }
  return { label: null, value: null };
}
export function appRowVerdicts(appUrl) {
  return { R01: appUrl ? 'PASS' : 'FAIL', R03: appUrl ? null : 'FAIL' };
}
