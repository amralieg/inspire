import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');

test('REQ-790: the value wizard components render no currency picker and the run level owns it', () => {
  for (const f of ['components/CalculateValueDialog.jsx', 'components/ValueEditPanel.jsx']) {
    assert.doesNotMatch(read(f), /<CurrencySelect/, f);
  }
  assert.match(read('pages/LaunchPage.jsx'), /<CurrencySelect id="run-currency"/);
});
