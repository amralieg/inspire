// REQ-641 / T-641: the pure first-paint verdict and the in-page Next observer of walk641.mjs (no browser import, so a unit test can load it).
export const WATCHED = ['tree', 'links', 'domains'];
// Links stays mounted (hidden) from the end of Classify (REQ-603), so its read may already be done when Links first shows: Next on at that
// first paint is right then. The failure is Next on while the read is still showing as loading, on any step.
export const STRICT_FIRST_PAINT = ['tree', 'domains'];
// Pure verdict. first[step] = { disabled, busy } read at the step's first paint; enabledWhileBusy = steps seen with Next on and a loading note visible.
export function firstPaintFailures(first, enabledWhileBusy = []) {
  const bad = WATCHED.filter((s) => !first?.[s]).map((s) => `T-641: Next was never seen at the first paint of ${s}`);
  for (const s of WATCHED.filter((x) => first?.[x])) {
    if (STRICT_FIRST_PAINT.includes(s) && first[s].disabled !== true) bad.push(`T-641: Next was enabled at the first paint of ${s}`);
    if (s === 'links' && first[s].disabled !== true && first[s].busy) bad.push('T-641: Next was enabled at the first paint of links while the links read was still loading');
  }
  for (const s of new Set(enabledWhileBusy)) bad.push(`T-641: Next was enabled while ${s} was still loading`);
  return bad;
}
export const watchNext = () => {
  window.__firstNext = {}; window.__nextBusy = [];
  const read = () => {
    const step = document.querySelector('[data-wiz-step]')?.getAttribute('data-wiz-step');
    const next = [...document.querySelectorAll('button')].find((b) => /^Next$/.test(b.textContent.trim()));
    if (!step || !next) return;
    // a loading note counts only when it is on screen (the hidden Links prefetch under Classify does not)
    const busy = [...document.querySelectorAll('[data-wiz-joins-loading]')].some((e) => !e.closest('[hidden]')) && step === 'links';
    if (!(step in window.__firstNext)) window.__firstNext[step] = { disabled: next.disabled, busy };
    if (busy && !next.disabled) window.__nextBusy.push(step);
  };
  new MutationObserver(read).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
};
