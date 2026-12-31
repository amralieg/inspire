// REQ-171: the use case page shows the run's Data Filters ("<column>: <text>"). The review walk reads that text instead of trusting a screenshot of the top of the drawer.
// expect = "column=text" (journey.mjs --expect-filter); texts = the innerText of every Data Filters element on the page.
export const dataFiltersProblem = (texts, expect) => {
  if (!expect) return '';
  const i = expect.indexOf('=');
  const want = i < 0 ? expect : `${expect.slice(0, i)}: ${expect.slice(i + 1)}`;
  const flat = (texts || []).map((t) => String(t).replace(/\s+/g, ' ').replace(/^Data Filters:?\s*/i, '').trim());
  return flat.some((t) => t.includes(want)) ? '' : `the use case page shows no Data Filters line "${want}"; found ${flat.length ? JSON.stringify(flat) : 'none'}`;
};
