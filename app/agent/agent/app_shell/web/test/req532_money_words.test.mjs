import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moneyLabel, moneyKindOf, pageMoneyLabel, MONEY_WORDS } from '../src/impact.js';
import { foundText } from '../src/freshness.js';

const alwaysSave = () => 'Could save';

test('REQ-532 must-fail (old behaviour): a label that is always "Could save" names a revenue gain as a saving', () => {
  assert.equal(alwaysSave('gain', 1932), MONEY_WORDS.saving);
  assert.notEqual(alwaysSave('gain', 1932), moneyLabel('gain', 1932));
});

test('REQ-532 fixed: the label follows the page money kind and the sign of the amount', () => {
  assert.equal(moneyLabel('gain', 1932), 'Gain');
  assert.equal(moneyLabel('variance', 1932), 'Gain');
  assert.equal(moneyLabel('variance', -40), 'Loss (at risk)');
  assert.equal(moneyLabel('variance', 0), 'Change');
  assert.equal(pageMoneyLabel({ money: { rule: 'gains' } }, [{ money: 1932 }]), 'Gain');
  assert.equal(pageMoneyLabel({ money: { rule: 'net' } }, [{ money: -5 }, { money: 1 }]), 'Loss (at risk)');
  assert.doesNotMatch(foundText({ could_save: 1932, to_fix: 2, currency: 'USD' }, 'gain'), /could save/i);
});

test('REQ-532 must-keep: a savings page still says Could save', () => {
  assert.equal(moneyKindOf({}), 'saving');
  assert.equal(pageMoneyLabel({ money: { rule: 'losses' } }, [{ money: 1932 }]), 'Could save');
  assert.match(foundText({ could_save: 1932, to_fix: 2, currency: 'USD' }), /that could save/);
});
