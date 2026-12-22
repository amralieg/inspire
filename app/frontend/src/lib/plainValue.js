export const MAX_SENTENCE_WORDS = 20;
export const BANNED_VALUE_TERMS = ['NPV', 'CAGR', 'IRR', 'ROI', 'gross', 'net', 'ramp', 'driver', 'drivers', 'amortized', 'baseline', 'throughput'];

const SWAPS = [
  [/\bat full ramp\b/gi, 'once it is fully running'],
  [/\bAbout (\S+) gross over 3 years, before any cost\./g, 'About $1 over 3 years, before any costs.'],
  [/\bAbout (\S+) net over 3 years after cost\b/g, 'About $1 over 3 years once costs are paid'],
  [/\bNo cost has been entered, so the value above is gross\./g, 'No cost has been entered, so the value above is before costs.'],
  [/\bNo value driver is turned on yet\./g, 'Nothing is switched on to improve yet.'],
  [/\bpaying back in\b/gi, 'earning the cost back in'],
  [/\bTuned from data\./g, 'Set from your data.'],
];

const plain = (text) => SWAPS.reduce((t, [from, to]) => t.replace(from, to), String(text ?? ''));

export const sentencesOf = (text) => String(text || '').split(/(?<=[.!?])\s+/).filter(Boolean);
export const wordCount = (s) => s.trim().split(/\s+/).filter(Boolean).length;
export const bannedIn = (text) => BANNED_VALUE_TERMS.filter((t) => new RegExp(`\\b${t}\\b`, 'i').test(text));
export const longSentences = (text) => sentencesOf(text).filter((s) => wordCount(s) > MAX_SENTENCE_WORDS);

export function plainStory(story) {
  if (!story) return story;
  return { ...story, headline: plain(story.headline), lines: (story.lines || []).map((l) => ({ ...l, text: plain(l.text) })) };
}
