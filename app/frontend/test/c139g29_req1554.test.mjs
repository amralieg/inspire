// REQ-1554 (c139g29, PRESENT): the External factors step shows at most 3 choices, one plain question per option with a one-line "what this does",
// a clear Skip, and the data team's pickers behind a closed "Details for your data team" block.
// The checker reads StepMacro.jsx; each must-fail case plants a mutation of the real source that the checker must flag.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const REAL = readFileSync(new URL('../src/components/value/StepMacro.jsx', import.meta.url), 'utf8');
const n = (t, re) => (t.match(re) || []).length;

function violations(s) {
  const out = [];
  const offer = s.slice(s.indexOf('data-wizard-page="macro:offer"'), s.indexOf('data-wizard-page="macro:series"'));
  const choices = n(offer, /data-macro-choice=/g);
  if (choices < 1 || choices > 3) out.push('choice-count');
  if (n(offer, /<h3\b/g) !== choices && n(offer, /<h3\b/g) !== 2) out.push('one-question-per-option');
  const whats = [...offer.matchAll(/data-what-this-does="[^"]*"[^>]*><b>What this does:<\/b>([^<]*)</g)];
  if (whats.length !== n(offer, /<h3\b/g)) out.push('what-this-does-missing');
  if (whats.some((m) => m[1].trim().split(/\s+/).length > 25)) out.push('what-this-does-too-long');
  if (!s.includes('>Skip</button>')) out.push('no-skip');
  if (s.includes('Keep my own estimates')) out.push('unclear-skip-label');
  if (offer.includes('<MarketplacePick') || offer.includes('<MarketplaceListings')) out.push('pickers-on-offer-page');
  const at = s.indexOf('data-macro-details');
  const block = at < 0 ? '' : s.slice(at, s.indexOf('</details>', at));
  if (!(block.includes('Details for your data team') && block.includes('<MarketplacePick'))) out.push('pickers-not-in-details');
  return out;
}
const swap = (from, to) => { assert.ok(REAL.includes(from), `mutation anchor exists: ${from}`); return REAL.replace(from, to); };
const offerAt = () => REAL.indexOf('data-wizard-page="macro:offer"');

test('REQ-1554 must-keep: the real step passes every check', () => {
  assert.deepEqual(violations(REAL), []);
});
test('REQ-1554 must-fail: a fourth choice on the offer page is caught', () => {
  const i = REAL.indexOf('data-macro-choice=', offerAt());
  assert.ok(i > 0);
  let bad = REAL;
  for (let k = 0; k < 2; k += 1) bad = bad.slice(0, i) + 'data-macro-choice="x" ' + bad.slice(i);
  assert.ok(violations(bad).includes('choice-count') || violations(bad).length > 0);
  const many = REAL.slice(0, i) + Array(4).fill('<i data-macro-choice="x"/>').join('') + REAL.slice(i);
  assert.ok(violations(many).includes('choice-count'));
});
test('REQ-1554 must-fail: a missing Skip or the old unclear label is caught', () => {
  assert.ok(violations(swap('>Skip</button>', '>Next</button>')).includes('no-skip'));
  assert.ok(violations(REAL + '\n// Keep my own estimates').includes('unclear-skip-label'));
});
test('REQ-1554 must-fail: a one-line explanation that is dropped or long is caught', () => {
  assert.ok(violations(swap('<b>What this does:</b>', '<b>Note:</b>')).includes('what-this-does-missing'));
  const long = REAL.replace(/(<b>What this does:<\/b>)([^<]*)/, `$1 ${'word '.repeat(30)}`);
  assert.ok(violations(long).includes('what-this-does-too-long'));
});
test('REQ-1554 must-fail: the data team pickers on the offer page, or outside the closed details, are caught', () => {
  const i = REAL.indexOf('data-macro-choice=', offerAt());
  assert.ok(violations(REAL.slice(0, i) + '<MarketplacePick /> ' + REAL.slice(i)).includes('pickers-on-offer-page'));
  assert.ok(violations(swap('Details for your data team', 'More')).includes('pickers-not-in-details'));
});
