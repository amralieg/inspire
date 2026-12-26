export const MAX_SENTENCE_WORDS = 20;
export const BANNED_VALUE_TERMS = ['NPV', 'CAGR', 'IRR', 'ROI', 'EBITDA', 'gross', 'net', 'ramp', 'driver', 'drivers', 'amortized', 'baseline', 'throughput'];

const SWAPS = [
  [/\bat full ramp\b/gi, 'once it is fully running'],
  [/\bAbout (\S+) gross over 3 years, before any cost\./g, 'About $1 over 3 years, before any costs.'],
  [/\bAbout (\S+) net over 3 years after cost\b/g, 'About $1 over 3 years once costs are paid'],
  [/\bNo cost has been entered, so the value above is gross\./g, 'No cost has been entered, so the value above is before costs.'],
  [/\bNo value driver is turned on yet\./g, 'Nothing is switched on to improve yet.'],
  [/\bpaying back in\b/gi, 'earning the cost back in'],
  [/\bTuned from data\./g, 'Set from your data.'],
  [/net present value/gi, 'value over the years'],
  [/\bNPV\b/g, 'value over the years'],
  [/\bCAGR\b/g, 'yearly growth'],
  [/\bROI\b/g, 'return'],
  [/\bEBITDA\b/g, 'operating profit'],
  [/\bpayback period\b/gi, 'time to earn it back'],
  [/\bamortiz\w*/gi, 'spread out'],
];

export const sentencesOf = (text) => String(text || '').split(/(?<=[.;!?])\s+/).filter(Boolean);
export const wordCount = (s) => s.trim().split(/\s+/).filter(Boolean).length;
export const bannedIn = (text) => BANNED_VALUE_TERMS.filter((t) => new RegExp(`\\b${t}\\b`, 'i').test(text));
export const longSentences = (text) => sentencesOf(text).filter((s) => wordCount(s) > MAX_SENTENCE_WORDS);

const swapped = (text) => SWAPS.reduce((t, [from, to]) => t.replace(from, to), String(text ?? '')).replace(/\s+/g, ' ').trim();
const shortened = (s) => {
  const w = s.split(' ');
  return w.length > MAX_SENTENCE_WORDS ? `${w.slice(0, MAX_SENTENCE_WORDS).join(' ').replace(/[,;:]$/, '')}.` : s;
};
export const plainWords = (text) => sentencesOf(swapped(text)).map(shortened).join(' ');

export function plainStory(story) {
  if (!story) return story;
  return { ...story, headline: plainWords(story.headline), lines: (story.lines || []).map((l) => ({ ...l, text: plainWords(l.text) })) };
}

export function plainDeepValue(deep, money) {
  if (!deep?.formula) return null;
  const lines = (deep.inputs || []).map((i) => plainWords(`${i.name}: ${money(i.value)} (${i.source === 'data' ? 'from the data' : 'assumption'})`));
  lines.push(plainWords(`Expect about ${money(deep.expected)} a year, between ${money(deep.low)} and ${money(deep.high)}, after costs of ${money(deep.cost)}.`));
  return { headline: plainWords(deep.formula), lines };
}
