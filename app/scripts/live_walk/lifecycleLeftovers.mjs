// REQ-800 uninstall-leaves-nothing check. Pure: no network, so a node test can plant a leftover.
// KINDS are the resource lists the install can make; an inventory is { kind: [name, ...] }.
export const KINDS = ['apps', 'jobs', 'schemas', 'folders', 'alerts', 'dashboards', 'genie_spaces'];

// What the install made: names present after it that were not in the baseline (the Inspire App itself is in the baseline).
export function made(baseline, after) {
  return Object.fromEntries(KINDS.map((k) => [k, (after[k] || []).filter((n) => !(baseline[k] || []).includes(n))]));
}

// Names of `made` that are still listed after the uninstall. An unreadable kind (null) is a failure too: nothing is assumed gone.
export function leftovers(madeBy, now) {
  const left = [];
  for (const k of KINDS) {
    if (now[k] == null) { left.push(`${k}: not readable after uninstall`); continue; }
    for (const n of madeBy[k] || []) if (now[k].includes(n)) left.push(`${k}: ${n}`);
  }
  return left;
}
