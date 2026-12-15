// Accessible = the person can read it AND the App's own identity can (REQ-418: discovery and the build read as the App), among what the person sees (REQ-521).
// Unprobed (null) falls back to what the person reads. `need` says who must be given access.
// REQ-593a R03: a browse-only table arrives as readable:false with inspire_readable:true (REQ-522 probes it with the App token only); the App reading it never makes it
// Accessible for a person who cannot, so it is never tickable and its Request asks for the person only.
export function rowOf(type, fullName, label, raw) {
  const person = raw.readable !== false && raw.request !== 'person'; // request:'person' = the listing's own read probe refused it
  const app = raw.inspire_readable;
  const settled = raw.schemas_decide ? 'partly' : ''; // REQ-803: the App holds USE CATALOG only, so the schemas below decide; the row never spins
  const unknown = app === null && person && type === 'CATALOG' && !settled; // C36-W11-03: not probed yet is not Accessible
  const accessible = person && (app === true || (app == null && !unknown));
  const state = accessible ? 'ok' : unknown ? 'unknown' : person ? 'app' : 'person'; // REQ-825: green both read, red the person cannot, amber only the App cannot
  return { type, fullName, label, accessible, unknown, settled, state, need: person ? ['inspire'] : app === true ? ['person'] : ['person', 'inspire'], owner: typeof raw.owner === 'string' ? raw.owner : '' };
}
