// REQ-067 / REQ-101 data walk helpers: the page verdict counts only what the page itself emitted, and a probe id is read from the full JSON.

// Run the page visit and return only the console errors and bad responses logged during it (the walker's own probes before or after never count).
export async function ownOf(log, visit) {
  const m = Object.fromEntries(Object.entries(log).map(([k, v]) => [k, v.length]));
  await visit();
  return Object.fromEntries(Object.entries(log).map(([k, v]) => [k, v.slice(m[k] || 0)]));
}

// First use case id of a /usecases reply. Parse the whole text: a sliced body is not valid JSON and yields no id.
export function firstUcId(text) {
  try {
    const j = JSON.parse(text);
    const l = j.use_cases || j.usecases || j.rows || (Array.isArray(j) ? j : []);
    return (l[0] && (l[0].use_case_id || l[0].id)) || '';
  } catch { return ''; }
}
