// REQ-585 items 8 and 9: pure checks over page text (no browser), so a node test can drive them. Each returns a list of failures.
// Item 8: a person-picked dev-looking schema is kept, with a warning that names it.
export function devPickFailures(selectionWarning, schema, nextEnabled) {
  const f = [];
  if (!String(selectionWarning || '').includes(schema)) f.push(`selection warning does not name ${schema}: "${String(selectionWarning || '').slice(0, 120)}"`);
  if (!/looks? like (a )?dev/i.test(String(selectionWarning || ''))) f.push('selection warning does not say the pick looks like dev');
  if (!nextEnabled) f.push('Next is disabled: the dev-looking pick was not kept');
  return f;
}
// Item 9: "Labelling tables: n of N tables" with 0 <= n <= N and N >= 1, seen at least once while the launch is pending.
export function labelProgress(text) {
  const m = /Labelling tables: (\d+) of (\d+) tables?/.exec(String(text || ''));
  if (!m) return null;
  const done = Number(m[1]); const total = Number(m[2]);
  return total >= 1 && done <= total ? { done, total } : null;
}
// REQ-585 item 8: poll until Next is enabled (the table count settles) for at most timeoutMs; returns true/false. Never asserts after a fixed short wait.
export async function waitEnabled(isEnabled, { timeoutMs = 90000, stepMs = 2000, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  for (let t = 0; ; t += stepMs) {
    if (await isEnabled()) return true;
    if (t >= timeoutMs) return false;
    await sleep(stepMs);
  }
}
