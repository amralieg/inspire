// REQ-1554: "External factor step in value is confusing: what to do with the marketplace, external data, the options".
// Fail-first: the step shows at most 3 choices, one plain question per option with a one-line "what this does" and a clear Skip;
// the data team's pickers stay in a closed block.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const s = readFileSync(new URL('../src/components/value/StepMacro.jsx', import.meta.url), 'utf8');
const offer = s.slice(s.indexOf('data-wizard-page="macro:offer"'), s.indexOf('data-wizard-page="macro:series"'));

test('REQ-1554 the offer page asks at most 3 choices, one plain question per option, each with a one-line what-this-does', () => {
  const choices = (offer.match(/data-macro-choice=/g) || []).length;
  assert.ok(choices >= 1 && choices <= 3, `choices ${choices}`);
  assert.equal((offer.match(/<h3\b/g) || []).length, 2, 'one question per option');
  assert.equal((offer.match(/data-what-this-does=/g) || []).length, 2);
  for (const m of offer.matchAll(/data-what-this-does="[^"]*"[^>]*><b>What this does:<\/b>([^<]*)</g)) assert.ok(m[1].trim().split(/\s+/).length <= 25, m[1]);
});
test('REQ-1554 a clear Skip is on the step and the old unclear label is gone', () => {
  assert.ok(s.includes('>Skip</button>'));
  assert.ok(!s.includes('Keep my own estimates'));
});
test('REQ-1554 must-fail guard: the data team pickers are inside a closed details block, not on the offer page', () => {
  assert.ok(!offer.includes('<MarketplacePick') && !offer.includes('<MarketplaceListings'));
  const at = s.indexOf('data-macro-details');
  const block = s.slice(at, s.indexOf('</details>', at));
  assert.ok(block.includes('Details for your data team') && block.includes('<MarketplacePick'));
});
test('REQ-1554 the data-set page opens with a one-line what-this-does so the options are not left unexplained', () => {
  const series = s.slice(s.indexOf('data-wizard-page="macro:series"'), s.indexOf('data-macro-details'));
  const m = series.match(/data-what-this-does="series"[^>]*><b>What this does:<\/b>([^<]*)</);
  assert.ok(m, 'the series page carries a what-this-does line');
  assert.ok(m[1].trim().split(/\s+/).length <= 25, m[1]);
});
