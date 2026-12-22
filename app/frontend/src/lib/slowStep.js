export const slowSteps = (steps, factor = 3) => {
  const t = steps.map((s) => s.seconds).sort((a, b) => a - b);
  const median = t[Math.floor(t.length / 2)] || 0;
  return steps.filter((s) => median > 0 && s.seconds > median * factor).map((s) => s.name);
};
