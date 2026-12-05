// c39 (REQ-585 item 8): the one name-based dev check. A name looks dev when one of its parts (split on anything that is not a letter or
// a digit, trailing digits allowed) is a dev word. Whole parts only, never a substring: "device", "latest" and "deal_stage" are not dev.
const DEV_WORDS = new Set(['dev', 'devel', 'development', 'test', 'testing', 'tst', 'qa', 'uat', 'sandbox', 'sbx', 'staging', 'stg',
  'scratch', 'tmp', 'temp', 'demo', 'poc', 'playground', 'sample', 'samples']);

export function looksDev(name) {
  return String(name == null ? '' : name).toLowerCase().split(/[^a-z0-9]+/)
    .some((part) => part && DEV_WORDS.has(part.replace(/\d+$/, '')));
}

export const devWarningText = (kind, name) => `${name} looks like a dev ${kind}; go/inspire advises production data.`;

// Up to 3 dev names get one line each; more collapse into one line with the count and the first names (a wall of lines hid the catalog list).
export function devWarningLines(picks) {
  const dev = picks.filter((p) => looksDev(p.name));
  if (dev.length <= 3) return dev.map((p) => devWarningText(p.kind, p.name));
  return [`${dev.length} ${dev[0].kind}s look like dev ${dev[0].kind}s; go/inspire advises production data. For example ${dev.slice(0, 3).map((p) => p.name).join(', ')}.`];
}
