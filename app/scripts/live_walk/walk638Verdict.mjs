// REQ-638: pure verdicts for walk638.mjs (no playwright import, so a test can load them).
export const fqns = (items) => items.map((i) => i.fqn);
export const reasonFailures = (outItems) => outItems.filter((i) => !String(i.reason || '').trim()).map((i) => `no reason on excluded ${i.fqn}`);
// Moving one schema must move that schema and its own children only: every other excluded item stays, and the list is not emptied unless it held only that schema.
export function moveFailures(before, after, moved) {
  const own = (f) => f === moved || f.startsWith(`${moved}.`);
  const out = [];
  const gone = before.filter((f) => !after.includes(f));
  const stayed = before.filter((f) => !own(f));
  if (!before.includes(moved)) out.push(`${moved} was not in Excluded before the click`);
  if (after.includes(moved)) out.push(`${moved} is still in Excluded after Include selected`);
  for (const f of gone) if (!own(f)) out.push(`${f} left Excluded though only ${moved} was clicked`);
  for (const f of stayed) if (!after.includes(f)) out.push(`${f} disappeared from Excluded`);
  if (stayed.length && !after.length) out.push('the Excluded list was emptied');
  return out;
}
export const emptyFailures = (text) => {
  const t = String(text || '').trim();
  if (!t) return ['nothing excluded but no line says why'];
  return /\n/.test(t) || t.length > 200 ? [`the why is not one line: ${t.slice(0, 80)}`] : [];
};

