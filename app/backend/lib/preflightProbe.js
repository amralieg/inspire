// REQ-800: every external probe of the Review access check shares one budget. A probe still running when the budget ends is named
// "unknown, why" in the answer (and the build re-checks it) instead of holding the whole route until the Apps proxy cuts it.
const PREFLIGHT_BUDGET_MS = 18000; // under the 20 s a person waits, on a cold warehouse too
// REQ-800: the Implement context shares the probes but answers the page in about a second; the preflight re-checks what was left unknown.
const CONTEXT_FEATURES_BUDGET_MS = 1500;
const UNKNOWN = Symbol('preflight probe unknown');

function createPreflightProbes(budgetMs = PREFLIGHT_BUDGET_MS, now = Date.now) {
  const end = now() + budgetMs;
  const unknown = [];
  // A probe that answers or fails inside the budget behaves as before (a failure rejects); one that does not answer resolves to UNKNOWN.
  function probe(name, run) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        unknown.push({ probe: name, why: `did not answer within ${Math.round(budgetMs / 1000)} s` });
        resolve(UNKNOWN);
      }, Math.max(0, end - now()));
      Promise.resolve().then(run).then(
        (value) => { clearTimeout(timer); resolve(value); },
        (err) => { clearTimeout(timer); reject(err); },
      );
    });
  }
  return { probe, unknown, budgetMs };
}

module.exports = { createPreflightProbes, PREFLIGHT_BUDGET_MS, CONTEXT_FEATURES_BUDGET_MS, UNKNOWN };
