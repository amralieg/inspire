// C47-CUJ-B-BUG-15 (REQ-503, D06): money in a translated document uses that language's number notation, keeping the run currency.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { moneyText } from '../src/lib/valueWizard.js';
import { trackingIdOf } from '../src/lib/useCaseFields.js';
import { ARGS } from './c27x_fixture.mjs';

test('C47-CUJ-B-BUG-15: money prints in the document language notation, keeping the currency', () => {
  const plain = (s) => s.replace(/[\s  ]/g, ' ');
  assert.equal(moneyText('USD', 25.4e6), '$25.4M', 'English unchanged');
  assert.equal(moneyText('USD', 25.4e6, 'English'), '$25.4M');
  assert.match(plain(moneyText('USD', 25.4e6, 'French')), /^25,4 M ?\$/, moneyText('USD', 25.4e6, 'French'));
  assert.match(moneyText('USD', 103.2e3, 'Arabic'), /ألف/, 'Arabic thousand word');
  assert.match(moneyText('USD', 25.4e6, 'Japanese'), /2540万/);
  assert.match(moneyText('EUR', 25.4e6, 'French'), /€/, 'run currency kept');
});

test('BUG-15: the document model carries the localized money text', () => {
  const values = Object.fromEntries(ARGS.useCases.map((r, i) => [trackingIdOf(r) || String(i + 1), { amount: 25.4e6, currency: 'USD' }]));
  const m = buildDocModel({ ...ARGS, values, language: 'French', options: defaultDocOptions('French') });
  assert.doesNotMatch(m.total.text, /^\$/, m.total.text);
  assert.match(m.total.text.replace(/\s/g, ' '), /M ?\$/, m.total.text);
});
