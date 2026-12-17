import { stripSentences } from '../../../../shared/sentenceStrip.mjs';
// C24 (RC7-B-12): text stored with a use case can carry machine markers: "[ESTIMATE: depends on `col`]" tags and `backticks` around names.
// A document is read by business people, so the markers become plain words: the tag turns into "(estimate: depends on col)" and backticks go.
const TAG_WORDS = { ESTIMATE: 'estimate', BASELINE: 'baseline', TARGET: 'target', WINDOW: 'window', MISSING_DATA: 'missing data' };
// K12-03: a label with a colon is a machine marker; the document says it in plain words ("(assumption: uplift 5%)" -> "(assuming uplift 5%)").
const LABEL_WORDS = { assumption: 'assuming ', estimate: 'estimated: ', 'missing data': 'data not available: ', baseline: 'baseline ', target: 'target ', window: 'window ' };
const LABEL_RE = /\((assumption|estimate|missing data|baseline|target|window):\s*/gi;
const TAG_RE = /\[\s*([A-Z_]+)\s*(?::\s*([^\[\]]*?))?\s*\]/g;

// W4-06: a model's own markers are not for the reader: "[ASSUMPTION ...]" (with or without a colon) and the sentence "... UNKNOWN FROM METADATA." are dropped.
// REQ-806: the sentence regexes are sticky and tried only where a sentence can start (shared/sentenceStrip.mjs): linear, same output as /tag|sentence/g.
const MARKER_TAG = /\[\s*ASSUMPTION\b[^\[\]]*\]\s*/y;
const MARKER_SENTENCE = /[^.!?\n]*\bUNKNOWN FROM METADATA\b[^.!?\n]*[.!?]?/y;

// C38-C03ar1-02: a KPI name that is a raw aggregate phrase ("sum of totalprice", "count_distinct of product") reads as words ("Total price", "Number of distinct product"). Other names pass through plainBusiness.
const KPI_AGG = { sum: 'Total', total: 'Total', average: 'Average', avg: 'Average', mean: 'Average', count: 'Number of', 'count distinct': 'Number of distinct', min: 'Lowest', minimum: 'Lowest', max: 'Highest', maximum: 'Highest', median: 'Median' };
export function kpiWords(name) {
  const text = plainBusiness(name).trim(); const m = /^(count[ _]distinct|sum|total|average|avg|mean|count|min(?:imum)?|max(?:imum)?|median)\s+of\s+(.+)$/i.exec(text);
  if (!m) return text;
  const lead = KPI_AGG[m[1].toLowerCase().replace('_', ' ')]; const rest = m[2].replace(/^(total|average|avg|number)(?=[a-z]{3})/i, '');
  return `${lead} ${rest}`;
}

// RC3-W4b-02: an "'a.b' schema" is a data location, not business text: "using the 'a.b' schema" goes as a phrase, and a sentence still naming one goes whole, like a marker.
const SCHEMA_AT_RE = /(?<!\s)\s*\b(?:in|from|using|on|of|across|within)\s+(?:the\s+)?['"`]?\b\w+\.\w+['"`]?\s+(?:schema|catalog|database)\b/gi;
const SCHEMA_RE = /[^.!?\n]*['"`]?\b\w+\.\w+['"`]?\s+(?:schema|catalog|database)\b[^.!?\n]*[.!?]?/iy; // REQ-806: (?<!\s) above starts a phrase only at the head of a whitespace run (the same leftmost match): linear

// The one strip class for every XML part (docx, pptx, xlsx).
export const XML_ILLEGAL_RE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

// Perf (W86): a pure function of its text, asked again for the same text by every document part of a 600 use case catalog.
const PLAIN_DOC = new Map();
export function plainDocText(value) {
  const key = String(value ?? '');
  let out = PLAIN_DOC.get(key);
  if (out === undefined) { out = plainDocTextOf(key); if (PLAIN_DOC.size >= 20000) PLAIN_DOC.clear(); PLAIN_DOC.set(key, out); }
  return out;
}
function plainDocTextOf(value) {
  const clean = String(value ?? '').replace(XML_ILLEGAL_RE, ''); // SE-2: a control character, U+FFFE/U+FFFF or a lone surrogate is not legal XML, so Office refuses the file
  return stripSentences(stripSentences(clean, MARKER_SENTENCE, MARKER_TAG).replace(SCHEMA_AT_RE, ''), SCHEMA_RE)
    .replace(TAG_RE, (all, tag, body) => {
      const word = TAG_WORDS[tag];
      if (!word) return all;
      const said = String(body || '').replace(/`/g, '').trim();
      return said ? `(${word}: ${said})` : `(${word})`;
    })
    .replace(/`/g, '')
    .replace(LABEL_RE, (all, label) => `(${LABEL_WORDS[label.toLowerCase()]}`);
}

// A foundation code ("F1") as its name; a code with no known name is left out rather than printed as a code. Other text is plain text.
export function foundationLabel(item, namesById) {
  const text = plainDocText(item).trim();
  if (!/^F\d+$/i.test(text)) return text;
  return String((namesById && namesById.get(text.toUpperCase())) || '').trim();
}

// REQ-561 (c27): a business line never prints a column or table identifier. "table.column" keeps the column, snake_case words become plain words ("on_hand" -> "on hand").
const SNAKE_ID = /\b[A-Za-z][A-Za-z0-9]*(?:_[A-Za-z0-9]+)+\b/g;
const CAMEL_ID = /\b[a-z]{3,}(?:[A-Z][a-z0-9]+|[A-Z]+\b)+\b/g; // W4-05: "totalPrice" -> "total price"; a short lower prefix ("iPhone", "eBay") is a brand, not a column
export const plainBusiness = (text) => String(text ?? '').replace(/`/g, '')
  .replace(/\b([A-Za-z][A-Za-z0-9]*(?:_[A-Za-z0-9]+)*)\.([A-Za-z][A-Za-z0-9]*(?:_[A-Za-z0-9]+)*)\b/g, (all, l, r) => (all.includes('_') ? r : all))
  .replace(SNAKE_ID, (id) => id.replace(/_/g, ' '));
export const plainCamel = (text) => plainBusiness(text).replace(CAMEL_ID, (id) => id.replace(/([A-Z][a-z0-9]+|[A-Z]+)/g, ' $1').toLowerCase()).replace(/\b(\w+) \1\b/gi, '$1'); // agent documents only: the use case doc model keeps camelCase inside its estimate tags

// RC3-W4b-02: a sentence that holds a qualified name (a.b.c), or says "join" and names one of the use case's own snake_case tables, is dropped (a bare column that is also a table name stays: the words are the business line).
// Call it before plainBusiness, which turns the underscores into spaces.
export function dropTableSentences(text, tables) {
  const names = (tables || []).map((t) => String(t).split('.').pop().trim()).filter((t) => t.includes('_'));
  const named = names.length ? new RegExp(`\\b(?:${names.join('|')})\\b`, 'i') : null;
  const join = (x) => named && /\bjoin/i.test(x) && named.test(x);
  return String(text ?? '').split(/(?<=[.!?])\s+/).filter((x) => !join(x) && !/\b\w+\.\w+\.\w+\b/.test(x)).join(' ');
}
