// REQ-532 (PRESENT proof): a money label and a run sentence follow the amount's kind and sign; a gain is never "could save".
import test from 'node:test';
import assert from 'node:assert/strict';
import * as impact from '../src/impact.js';
import * as fresh from '../src/freshness.js';

// The invariant, applied to any implementation of the label and the run phrase.
function moneyInvariant({ moneyLabel, runMoneyPhrase }) {
  assert.doesNotMatch(moneyLabel('gain', 1932), /could save/i, 'a gain label');
  assert.doesNotMatch(moneyLabel('variance', 1932), /could save/i, 'a positive variance label');
  assert.match(moneyLabel('variance', -5), /loss/i, 'a negative variance label');
  assert.doesNotMatch(runMoneyPhrase('gain', 1932), /could save/i, 'a gain run phrase');
  assert.doesNotMatch(runMoneyPhrase('variance', 1932), /could save/i, 'a positive variance run phrase');
  assert.match(runMoneyPhrase('variance', -5), /loss/i, 'a negative variance run phrase');
  assert.match(moneyLabel('saving', 10), /could save/i, 'a saving keeps its word');
}

test('REQ-532 must-fail: a stub that always says "Could save" is caught', () => {
  const broken = { moneyLabel: () => 'Could save', runMoneyPhrase: () => 'that could save' };
  assert.throws(() => moneyInvariant(broken), /could save|gain label/i);
});

test('REQ-532 must-keep: the real label and run phrase follow kind and sign', () => {
  moneyInvariant({ moneyLabel: impact.moneyLabel, runMoneyPhrase: fresh.runMoneyPhrase });
  const rows = [{ money: 1932 }];
  assert.doesNotMatch(impact.pageMoneyLabel({ money: { rule: 'gains' } }, rows), /could save/i);
  assert.doesNotMatch(impact.pageMoneyLabel({ money: { rule: 'net' } }, rows), /could save/i);
  assert.match(impact.pageMoneyLabel({ money: { rule: 'net' } }, [{ money: -3 }]), /loss/i);
  assert.doesNotMatch(fresh.foundText({ could_save: 1932, to_fix: 2, currency: 'USD' }, 'gain'), /could save/i);
});
