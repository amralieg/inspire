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
export function discoveryRunBody({ business, db, wh, tables, out }) {
  return {
    inspire_database: db,
    warehouse_id: wh,
    // The Start page names the session itself (newSessionId in frontend/src/lib/runState.js); without it the launch record holds no session id and no one is its launcher.
    params: { '00_business_name': business, '01_uc_metadata': tables.join(','), '02_inspire_database': db, '14_session_id': String(Date.now()) + String(Math.floor(Math.random() * 1e6)), '15_operation': 'Discover Use Cases', '11_generation_path': out },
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

// A failed build is reported by its status_message (the cause); the JSON dump opens with spec_json and the cause was cut off (run 31950231271225).
export function buildFailure(body) {
  const l = (body && body.latest) || body || {};
  const msg = String(l.status_message || (body && body.status_message) || '').replace(/\s+/g, ' ').trim();
  return `build failed: ${msg ? msg.slice(0, 600) : JSON.stringify({ status: l.status, spec_version: l.spec_version })}`;
}
