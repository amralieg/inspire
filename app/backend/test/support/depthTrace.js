// c128b1 (REQ-1389): the serial depth of a route's workspace calls, by a logical clock, not by wall time.
// A call starts at depth 1 + (the deepest call that had already finished when it started). Calls that wait side by side share a depth;
// a call that waits for another to answer sits one deeper. Every call takes the same short delay, so "finished before it started" means "waited for".
// depth() is the number of rounds the route's calls take one after the other; calls() is how many calls it made (a repeated read counts again).
function makeTrace(delayMs = 12) {
  let deepestDone = 0;
  const log = [];
  const wrap = (fn, kind, labelAt = 0) => async (...args) => {
    const entry = { kind, depth: deepestDone + 1, label: String(api.labelOf ? api.labelOf(...args) : args[labelAt] ?? '').replace(/\s+/g, ' ').slice(0, 140) };
    log.push(entry);
    await new Promise((done) => setTimeout(done, delayMs));
    try {
      return await fn(...args);
    } finally {
      deepestDone = Math.max(deepestDone, entry.depth);
    }
  };
  const api = { wrap, log, depth: () => Math.max(0, ...log.map((e) => e.depth)), calls: () => log.length, reset() { deepestDone = 0; log.length = 0; } };
  return api;
}
module.exports = { makeTrace };
