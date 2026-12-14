// REQ-806 (C76 fix806o): the Review of a 600 use case run waited 7-10 s on a busy shared warehouse for answers that do not change once a
// run starts: the scope it was launched with and who launched it. The App keeps them a short while (keptMs), at most
// `max` of them, the oldest dropped first. A kept answer is never older than keptMs; clear() drops them all.
function createKept({ keptMs, max = 500, now = Date.now } = {}) {
  const kept = new Map();
  return {
    get(key) {
      const e = key ? kept.get(key) : undefined;
      if (!e) return undefined;
      if (now() >= e.until) { kept.delete(key); return undefined; }
      return e.value;
    },
    set(key, value) {
      if (!key) return;
      kept.delete(key);
      if (kept.size >= max) kept.delete(kept.keys().next().value);
      kept.set(key, { until: now() + keptMs, value });
    },
    clear() { kept.clear(); },
    get size() { return kept.size; },
  };
}

// The scope and the launcher of a run are written once, when it starts: kept 30 minutes.
const LAUNCH_FACTS_KEPT_MS = 30 * 60000;

module.exports = { createKept, LAUNCH_FACTS_KEPT_MS };
