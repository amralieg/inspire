// REQ-821b: compact amounts keep one decimal on K/M/B/T; every money amount above 0 and under 1 reads "<$1".
import test from 'node:test';
import assert from 'node:assert/strict';
import { stakeShort, stakeAmount, compactNumber } from '../src/lib/targetKpi.js';
import { amountText as reviewAmount } from '../src/lib/moneyReview.js';
import { promptCacheText } from '../src/lib/runPlanClient.js';
import { money as docMoney } from '../src/lib/docgen/designs/core.js';
import * as shell from '../../agent/agent/app_shell/web/src/format.js';
import * as shellMoney from '../../agent/agent/app_shell/web/src/money.js';

const usd = { kind: 'money', unit: 'USD' };

test('compact K/M/B/T keep one decimal', () => {
  assert.equal(compactNumber(1500), '1.5K');
  assert.equal(compactNumber(2_500_000), '2.5M');
  assert.equal(compactNumber(1_234_000_000), '1.2B');
  assert.equal(compactNumber(2_250_000_000_000), '2.3T');
  assert.equal(shell.compact(1_234_567), '1.2M');
  assert.equal(shell.compact(1_234_000_000), '1.2B');
});

test('the App: money above 0 and under 1 reads <$1', () => {
  assert.equal(stakeShort(0.42, usd), '<$1');
  assert.equal(stakeAmount(0.42, usd), '<$1');
  assert.equal(reviewAmount(0.42, 'money', 'USD'), '<$1');
  assert.equal(promptCacheText({ hit_pct: 60, saved_usd: 0.42 }), 'Prompt cache: 60% cached · <$1 saved');
  assert.equal(stakeShort(0, usd), '$0');
  assert.equal(stakeShort(1, usd), '$1');
  assert.equal(stakeAmount(0.42, { kind: 'count', unit: 'hours' }), '0 hours');
});

test('docs and the App shell: money under 1 reads <$1', () => {
  assert.equal(docMoney(0.42, 'USD'), '<$1');
  assert.equal(shell.money(0.42, 'USD'), '<$1');
  assert.equal(shell.wholeMoney(0.42, 'USD'), '<$1');
  assert.equal(shellMoney.amountText(0.42, 'money', 'USD'), '<$1');
  assert.equal(shell.money(0, 'USD'), '$0');
  assert.equal(shell.wholeMoney(1234.5, 'USD'), '$1,235');
});
