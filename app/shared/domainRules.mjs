// REQ-587 G1/W6: the ONE JS validator for domain and subdomain names. It reads domain_rules.json and is checked against
// domain_rules_fixtures.json by backend/test/domainRulesFixtures.test.js. The wizard and the backend both import it; no other validator exists.
import RULES from './domain_rules.json' with { type: 'json' };

export const DOMAIN_RULES = RULES;
// A domain under this many tables is offered for merge (design critique 3, "about 8").
export const MERGE_BELOW_TABLES = 8;
// The most tables one domains/propose request takes; the backend refuses more and the wizard sends batches of this size.
export const DOMAIN_TABLES_MAX = 3000;
export const PROBLEM_TEXT = {
  empty: 'A name is needed.',
  spacing: 'Remove extra spaces.',
  characters: 'Use letters and digits only.',
  case: 'Start each word with a capital letter.',
  plural: 'A domain name is singular.',
};

const kindRule = (kind) => (kind === 'subdomain' ? RULES.subdomain : RULES.domain);
const ruleWords = (kind) => kindRule(kind).words;
export const ruleText = (kind) => (kind === 'subdomain'
  ? `A subdomain is exactly ${RULES.subdomain.words} words.`
  : `A domain is ${RULES.domain.words} word${RULES.domain.words === 1 ? '' : 's'}${RULES.domain.singular ? ', singular' : ''}.`);
export const problemText = (code, kind) => (code === 'word_count' ? ruleText(kind) : PROBLEM_TEXT[code] || '');

const keepAsIs = new Set((RULES.domain.keep_as_is || []).map((w) => w.toLowerCase()));
const wordsOf = (name) => name.split(' ').filter(Boolean);
const cased = (w) => w !== w.toLowerCase() || w !== w.toUpperCase();
const wordCase = (w) => !cased(w) || w === w.toUpperCase() || w === w[0].toUpperCase() + w.slice(1).toLowerCase();
const capitalise = (w) => (!cased(w) || w === w.toUpperCase() ? w : w[0].toUpperCase() + w.slice(1).toLowerCase());

function singular(word) {
  if (keepAsIs.has(word.toLowerCase())) return word;
  const lower = word.toLowerCase();
  if (/(ss|us|is)$/.test(lower) || !lower.endsWith('s') || lower.length < 3) return word;
  if (/[^aeiou]ies$/.test(lower)) return `${word.slice(0, -3)}y`;
  if (/(ch|sh|x|z|ss)es$/.test(lower)) return word.slice(0, -2);
  return word.slice(0, -1);
}
const isPlural = (word) => singular(word) !== word;

// -> { valid, repaired, problems[] }. userNamed: the person typed the name, so word count and plural stay as typed (problems carry user_kept).
export function validateName(rawName, kind = 'domain', userNamed = false) {
  const raw = typeof rawName === 'string' ? rawName : '';
  if (!raw.trim()) return { valid: false, repaired: null, problems: ['empty'] };
  const problems = [];
  // "&" counts only between two letters or digits (R&D); every other symbol is a character problem.
  const marked = raw.replace(/(?<=[\p{L}\p{N}])&(?=[\p{L}\p{N}])/gu, '\u0001');
  if (/[^\p{L}\p{M}\p{N} \u0001]/u.test(marked)) problems.push('characters');
  if (raw.trim() !== raw || / {2,}/.test(raw)) problems.push('spacing');
  let fixed = marked.replace(/[^\p{L}\p{M}\p{N} \u0001]/gu, '').replace(/\u0001/g, '&').replace(/ {2,}/g, ' ').trim();
  if (!wordsOf(fixed).every(wordCase)) problems.push('case');
  fixed = wordsOf(fixed).map(capitalise).join(' ');
  const words = wordsOf(fixed);
  if (words.length !== ruleWords(kind)) problems.push('word_count');
  if (kind === 'domain' && RULES.domain.singular && words.length === 1 && isPlural(words[0])) { problems.push('plural'); fixed = singular(words[0]); }
  const order = ['empty', 'spacing', 'characters', 'case', 'word_count', 'plural'];
  problems.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const repaired = fixed && fixed !== raw ? fixed : null;
  if (userNamed) {
    const hard = problems.filter((p) => p !== 'word_count' && p !== 'plural');
    if (hard.length) return { valid: false, repaired, problems };
    return { valid: true, repaired: null, problems: problems.length ? [...problems, 'user_kept'] : [] };
  }
  if (!problems.length) return { valid: true, repaired: null, problems: [] };
  return { valid: false, repaired: problems.every((p) => p === 'word_count') ? null : repaired, problems };
}

// The refusal line the wizard shows: the first problem's rule.
export const refusal = (verdict, kind) => (verdict.valid ? '' : problemText(verdict.problems[0], kind));
export const domainCountProblem = (n) => (n < RULES.domain_count.min ? `At least ${RULES.domain_count.min} domains are needed.`
  : n > RULES.domain_count.max ? `At most ${RULES.domain_count.max} domains are allowed.` : '');

// RC7W-W1b-06: a name the person typed is theirs. Word count and plural are advice (userNamed keeps them); only a real defect (empty, characters, case, spacing) is refused.
export function acceptTyped(value, kind = 'domain') {
  const v = validateName(value, kind, true);
  return v.valid ? { ok: true, name: value.trim() } : { ok: false, problem: problemText(v.problems[0], kind), repaired: v.repaired };
}
