
const lifecycleLeftovers = (before, after) => {
  const keep = new Set(before);
  return after.filter((r) => !keep.has(r) && r.running !== false).map((r) => r.id || r).sort();
};

module.exports = { lifecycleLeftovers };
