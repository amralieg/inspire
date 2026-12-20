// REQ-652: the verdict for one wizard page, from what the walk read on it: exactly one plain question (a sentence ending in "?"), a non-empty explainer and an "For example:" line.
export function questionFailures(p) {
  const f = [];
  if (p.questions !== 1) f.push(`${p.name}: ${p.questions} [data-step-question], want 1`);
  else if (!/\?\s*$/.test(p.question || '') || (p.question || '').trim().split(/\s+/).length < 3) f.push(`${p.name}: question is not a plain question: "${p.question}"`);
  if (p.explainers !== 1 || !(p.explainer || '').trim()) f.push(`${p.name}: ${p.explainers} explainer(s), want one with text`);
  if (p.examples !== 1 || !/^For example:\s*\S/.test((p.example || '').trim())) f.push(`${p.name}: example text missing or not "For example: ..." ("${p.example || ''}")`);
  return f;
}
