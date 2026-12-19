// REQ-649: after the table choice, "Let Inspire find suitable data" and "Let me choose" share every later step. Pure helpers, no playwright.
// A step signature is the list of its elements as "tag[role]{data-attribute names}", consecutive repeats collapsed (row counts depend on the data, structure does not).
export const collapse = (items) => items.filter((x, i) => i === 0 || x !== items[i - 1]);
export const signatureOf = (elements) => collapse(elements.map((e) => `${e.tag}${e.role ? `[${e.role}]` : ''}{${[...(e.data || [])].sort().join(',')}}`));
// Returns the differences between two step signatures: "only in A: x" / "only in B: x" as multiset-free set differences, in order.
export function diffSignatures(a, b) {
  const sa = new Set(a), sb = new Set(b);
  return [...a.filter((x) => !sb.has(x)).map((x) => `only in A: ${x}`), ...b.filter((x) => !sa.has(x)).map((x) => `only in B: ${x}`)];
}
// The static labels of a step (button names, headings), so a changed label shows even when the structure matches. Labels holding a digit are data, not chrome, and are dropped.
export const chromeLabels = (labels) => [...new Set(labels.map((s) => s.replace(/\s+/g, ' ').trim()).filter((s) => s && s.length <= 40 && !/\d/.test(s)))].sort();
