// REQ-479 walk checks, pure (no browser, no network) so a node test can prove them.
// A permission message: what a person must never read on Build when the person holds the grant right.
export const PERMISSION_RE = /PERMISSION_DENIED|Permission Required|permission denied|cannot share|could not share|Inspire cannot|GRANT MANAGE|GRANT SELECT|does not have (?:the )?(?:MANAGE|SELECT)/gi;
export function permissionMessages(text) {
  return [...new Set(String(text || '').match(PERMISSION_RE) || [])];
}
// A recipient named more than once: an email address that occurs twice inside one sentence about sharing/granting.
export function namedTwice(text) {
  const out = [];
  for (const sentence of String(text || '').split(/(?<=[.!?\n])\s+/)) {
    if (!/send|share|grant/i.test(sentence)) continue;
    const seen = {};
    for (const m of sentence.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) || []) seen[m] = (seen[m] || 0) + 1;
    for (const [k, v] of Object.entries(seen)) if (v > 1) out.push(k);
  }
  return [...new Set(out)];
}
// REQ-479: the body of POST /api/run for a Discover run. The notebook reads its widgets by name ("01_uc_metadata" holds the tables, "02_inspire_database"
// the database); the database and warehouse are read from the body's top level, not from params. Legacy keys (catalogs, tables) leave UC Metadata empty.
// The session id is the walker's own, in the page's form (newSessionId in frontend/src/lib/runState.js): the launch record is keyed by it, so a
// session the walker did not name has no launcher on record and grant-access answers 403 "no record of who launched" (run 971536164019955).
export function newWalkSessionId(now = Date.now(), random = Math.random()) {
  return String(now) + String(Math.floor(random * 1e6));
}
export function discoveryRunBody({ business, db, wh, tables, out, session }) {
  if (!/^\d+$/.test(String(session || ''))) throw new Error('a Discover run needs the walker\'s own numeric 14_session_id');
  return {
    inspire_database: db,
    warehouse_id: wh,
    params: { '14_session_id': String(session), '00_business_name': business, '01_uc_metadata': tables.join(','), '02_inspire_database': db, '15_operation': 'Discover Use Cases', '11_generation_path': out },
  };
}
// REQ-479: POST /api/run answers 202 { state: 'starting', launch_id } while the launch is still starting (REQ-C65-RUNLAUNCH); the client asks
// GET /api/run/launch/:id until it holds the run (200) or the launch's own refusal. `first` is the POST answer, `send(method, path)` one call.
export async function followRunLaunch(first, send, { pollMs = 3000, maxMs = 300000 } = {}) {
  const t0 = Date.now();
  let r = first;
  while (r && r.json && r.json.state === 'starting' && r.json.launch_id) {
    if (Date.now() - t0 > maxMs) throw new Error(`launch ${r.json.launch_id} still starting after ${maxMs} ms`);
    await new Promise((res) => setTimeout(res, pollMs));
    r = await send('GET', `/api/run/launch/${encodeURIComponent(r.json.launch_id)}`);
  }
  return r;
}
// REQ-479: the use cases GET /api/inspire/usecases answers, whatever the envelope. The id of a discovered use case is not always N01-U01 (the first
// session on a database numbers its use cases from its own counter), so a walk builds on an id the session holds (run 545953284511719 got a 404 on N01-U01).
export function useCaseRows(json) {
  const j = json || {};
  return j.usecases || j.use_cases || (Array.isArray(j) ? j : []);
}
export function pickUseCaseId(json, wanted) {
  if (wanted) return String(wanted);
  const first = useCaseRows(json)[0] || {};
  return String(first.id ?? first.use_case_id ?? first.usecase_id ?? first.No ?? first.no ?? '');
}
// REQ-479, SEC-01 (W1): a Build never grants for the person silently. Submit answers 409 { app_unreadable: { can_grant: true, tables } } and the page
// offers the person's own Grant click (grant-access, run with the person token), then builds again. The walk does what the page does:
// submit, on that offer call grant-access once, submit again. Any other answer (200, another 409, can_grant false) is returned as it is.
// `submit()` and `grant(tables)` each answer { status, ok, json }; the result keeps all three answers for the checks.
export async function submitWithPersonGrant(submit, grant) {
  const first = await submit();
  const offer = first && first.status === 409 && first.json && first.json.app_unreadable;
  if (!offer || offer.can_grant !== true || !(offer.tables || []).length) return { first, granted: null, final: first };
  const granted = await grant(offer.tables);
  if (!granted.ok) return { first, granted, final: granted };
  return { first, granted, final: await submit() };
}

// REQ-479: the Build's own App is created at publish, so its service principal cannot be granted at submit. The build job runs as the Inspire App
// principal, which may hold no MANAGE; the build then ends failed with "could not be given read access" and the page offers the person's own
// Grant click (app-reads, action grant). The walk does what the page does: wait for the build to end, on that failure grant once with the person
// token, build again once, wait again. `wait()` answers the first built or failed status { st, body }; `grantApp()` and `resubmit()` answer { ok, json }.
export const APP_UNREAD_RE = /could not be given read access/;
export async function buildWithAppGrant({ wait, grantApp, resubmit }) {
  const first = await wait();
  if (first.st !== 'failed' || !APP_UNREAD_RE.test(JSON.stringify(first.body))) return { final: first, grant: null, rebuilt: false };
  const grant = await grantApp();
  if (!grant.ok || (grant.json || {}).state !== 'readable') return { final: first, grant, rebuilt: false };
  const again = await resubmit();
  if (!again.ok) return { final: first, grant, rebuilt: false, resubmit: again };
  return { final: await wait(), grant, rebuilt: true };
}

// The wait names what the status read said, with the HTTP status when the answer carried no build status (run 208840495797682 ended "no status v0" and never said why).
export function statusLine(x) {
  const http = x && x.http !== undefined && x.http !== 200 ? ` http ${x.http} ${String(x.err || '').slice(0, 160)}` : '';
  return `${(x && x.st) || 'no status'} v${(x && x.ver) || 0} ${String((x && x.body && x.body.status_message) || (x && x.body && x.body.latest && x.body.latest.status_message) || '').slice(0, 120)}${http}`;
}

// A session that already has a build in flight answers a submit 409 "spec vN is still queued; your edit applies after the current run".
// That is the product guarding a running build, not a REQ-479 fault: wait for the build to end (`idle()`), then submit again, at most `tries` times.
export const QUEUED_RE = /still queued/;
export async function submitAfterQueued(submit, idle, tries = 3) {
  let r = await submit();
  for (let i = 0; i < tries && r && r.status === 409 && QUEUED_RE.test(String((r.json || {}).error || '')); i += 1) { await idle(); r = await submit(); }
  return r;
}
