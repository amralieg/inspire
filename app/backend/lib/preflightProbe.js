// REQ-800: every external probe of the Review access check shares one budget. A probe still running when the budget ends is named
// "unknown, why" in the answer (and the build re-checks it) instead of holding the whole route until the Apps proxy cuts it.
const PREFLIGHT_BUDGET_MS = 18000; // under the 20 s a person waits, on a cold warehouse too
const UNKNOWN = Symbol('preflight probe unknown');

function createPreflightProbes(budgetMs = PREFLIGHT_BUDGET_MS, now = Date.now) {
  const end = now() + budgetMs;
  const unknown = [];
  const timings = {};
  // A probe that answers or fails inside the budget behaves as before (a failure rejects); one that does not answer resolves to UNKNOWN.
  function probe(name, run) {
    const began = now();
    // REQ-1260: each probe's own duration rides the answer, so a walk over the bar names the slowest stage.
    const took = () => { timings[name] = Math.max(timings[name] || 0, now() - began); };
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        unknown.push({ probe: name, why: `did not answer within ${Math.round(budgetMs / 1000)} s` });
        resolve(UNKNOWN);
      }, Math.max(0, end - now()));
      Promise.resolve().then(run).then(
        (value) => { clearTimeout(timer); took(); resolve(value); },
        (err) => { clearTimeout(timer); took(); reject(err); },
      );
    });
  }
  return { probe, unknown, timings, budgetMs };
}

module.exports = { createPreflightProbes, PREFLIGHT_BUDGET_MS, UNKNOWN };
