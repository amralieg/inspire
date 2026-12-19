// REQ-414: the review walk reads which AI-native kinds the Discover run proposed from the captured use case JSON, instead of trusting a screenshot.
// bodies = the parsed JSON of every captured use case API response; expect = comma list of kind ids (journey.mjs --expect-kinds).
const kindsIn = (node, out) => {
  if (Array.isArray(node)) node.forEach((x) => kindsIn(x, out));
  else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if ((k === 'use_case_kind' || k === 'kind') && typeof v === 'string') out.add(v);
      else kindsIn(v, out);
    }
  }
  return out;
};
export const kindsSeen = (bodies) => [...kindsIn(bodies, new Set())].sort();
export const aiKindsProblem = (bodies, expect) => {
  const want = String(expect || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!want.length) return '';
  const seen = new Set(kindsSeen(bodies));
  const missing = want.filter((k) => !seen.has(k));
  return missing.length ? `kinds not proposed: ${missing.join(', ')}; seen ${JSON.stringify([...seen])}` : '';
};
