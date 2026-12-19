// D-180A verdict, pure so a test imports it without Playwright.
export const metricProblem = (names, tables, metric) => {
  const missing = tables.filter((t) => !names.includes(t));
  const out = [];
  if (missing.length) out.push(`plain table(s) not listed: ${missing.join(', ')}`);
  if (names.includes(metric)) out.push(`metric view ${metric} is listed`);
  return out;
};
