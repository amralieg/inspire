// REQ-311: Request for Access from the Permission Required dialog. The check reads the destinations once per dialog; the send files the
// requests as the signed-in person (and for each grantee the backend resolves). Both pass the dialog's GRANT statements.
import { makeApiPostJson } from './apiClient.js';
import { statementObjects } from './accessRequestText.js';
import { accessBatches, withAccessNeed } from './tableScope.js';
export { offerShown, accessRequestResultText, statementsOf } from './accessRequestText.js';

const post = makeApiPostJson({});

// raise: false keeps a refusal on the caller's side, so the dialog shows its own plain reason and never opens over itself.
export const checkAccessRequest = (statements) => post('/api/access-request/check', { statements }, { raise: false });
// c36 (REQ-795): Try again re-checks only whether the person can read the objects ({type, full_name}) now; it never sends a request.
export const canReadNow = (objects) => post('/api/access-request/check', { objects: objects.map(({ type, full_name }) => ({ type, full_name })) }, { raise: false });
// REQ-828: every table the person asked for in this session ({type, full_name}), kept here so every Request Access path shares one set.
const requested = new Map();
let requestedList = [];
const listeners = new Set();
const remember = (objects) => {
  for (const { type, full_name } of objects) requested.set(full_name, { type: String(type).toUpperCase(), full_name });
  requestedList = [...requested.values()];
  listeners.forEach((l) => l());
};
export const subscribeRequested = (l) => { listeners.add(l); return () => listeners.delete(l); };
export const getRequested = () => requestedList;
export const sendAccessRequest = async (statements) => {
  const body = await post('/api/access-request', { statements }, { raise: false });
  if (body?.sent) remember(statementObjects(statements));
  return body;
};

// REQ-521: one request for every picked object ({type: CATALOG|SCHEMA|TABLE, full_name}); the server knows who asks.
// REQ-522: an object also carries need (['inspire'] or ['person', 'inspire']) when Inspire's own account must be given access too.
export const requestAccessFor = async (objects) => {
  const bodies = [];
  for (const batch of accessBatches(withAccessNeed(objects))) bodies.push(await post('/api/access-request', { objects: batch }, { raise: false }));
  const body = bodies.length <= 1 ? bodies[0] : { ...bodies[0], results: bodies.flatMap((b) => (Array.isArray(b?.results) ? b.results : [])) };
  const sent = new Set((Array.isArray(body?.results) ? body.results : []).filter((r) => r.sent).map((r) => r.full_name));
  remember(objects.filter((o) => sent.has(o.full_name)));
  return body;
};
