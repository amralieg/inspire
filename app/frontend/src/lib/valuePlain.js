const PLAIN = [[/net present value/gi, 'value over the years'], [/\bNPV\b/g, 'value over the years'], [/\bCAGR\b/g, 'yearly growth'], [/\bROI\b/g, 'return'], [/\bEBITDA\b/g, 'operating profit'], [/\bpayback period\b/gi, 'time to earn it back'], [/\bamortiz\w*/gi, 'spread out']];
export const MAX_WORDS = 20;
export function plainWords(text) {
  const swapped = PLAIN.reduce((t, [re, to]) => t.replace(re, to), String(text || '')).replace(/\s+/g, ' ').trim();
  return swapped.split(/(?<=[.;!?])\s+/).map((s) => { const w = s.split(' '); return w.length > MAX_WORDS ? `${w.slice(0, MAX_WORDS).join(' ').replace(/[,;:]$/, '')}.` : s; }).join(' ');
}
export function plainDeepValue(deep, money) {
  if (!deep?.formula) return null;
  const lines = (deep.inputs || []).map((i) => plainWords(`${i.name}: ${money(i.value)} (${i.source === 'data' ? 'from the data' : 'assumption'})`));
  lines.push(plainWords(`Expect about ${money(deep.expected)} a year, between ${money(deep.low)} and ${money(deep.high)}, after costs of ${money(deep.cost)}.`));
  return { headline: plainWords(deep.formula), lines };
}
export const valueBlocks = ({ loading, none, status }) => ({ big: !loading && !none && status !== 'measured', box: !loading && (none || status === 'measured') });
