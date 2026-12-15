// Pure helper: WALK_APP must be the App's https URL. A bare App name used to pass through and crash the first row with
// "TypeError: Invalid URL" (walkwiz9 run 681686192522871), so it is rejected up front with a message that names the fix.
export function normalizeApp(raw) {
  const s = String(raw || '').trim().replace(/\/+$/, '');
  if (!s) return '';
  let u;
  try { u = new URL(s); } catch (e) { u = null; }
  if (!u || u.protocol !== 'https:' || !u.host.includes('.')) throw new Error(`WALK_APP must be the App https URL, got "${s.slice(0, 80)}" (pass --app https://<app>.<region>.databricksapps.com to submit_walk.py)`);
  return s;
}
