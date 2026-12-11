// REQ-821: money and plain numbers show no decimals (en-US, half away from zero); percentages are whole; compact K/M/B stay as they are.
import test from 'node:test';
import assert from 'node:assert/strict';
import { wholeText, stakeAmount, kpiValue, compactNumber } from '../src/lib/targetKpi.js';
import { amountText as wizardAmount, countText, figureText } from '../src/lib/valueWizard.js';
import { amountText as reviewAmount } from '../src/lib/moneyReview.js';
import { matchRateText, formatBaseline } from '../src/lib/v130UseCase.js';
import { moneyText } from '../src/lib/valueWizard.js';
import { promptCacheText } from '../src/lib/runPlanClient.js';
import * as shell from '../../agent/agent/app_shell/web/src/format.js';
import * as shellMoney from '../../agent/agent/app_shell/web/src/money.js';

const NO_DECIMAL = /^[^.]*$/;

test('wholeText rounds half away from zero, groups en-US, never prints -0', () => {
  assert.equal(wholeText(1234567.5), '1,234,568');
  assert.equal(wholeText(-2.5), '-3');
  assert.equal(wholeText(2.4), '2');
  assert.equal(wholeText(-0.2), '0');
});

test('the App formatters print no decimals for money, numbers and percents', () => {
  assert.equal(stakeAmount(1234.567, { unit: 'USD' }), '1,235 USD');
  assert.equal(kpiValue(12.5, '%'), '13%');
  assert.equal(wizardAmount(99.5), '100');
  assert.equal(countText(-2.5), '-3');
  assert.equal(figureText('pct', 12.34, 'USD'), '12%');
  assert.equal(figureText('number', 3.14159, 'USD'), '3');
  assert.equal(reviewAmount(0.256, 'percent'), '26%');
  assert.equal(reviewAmount(1234.5, 'money', 'USD'), '1,235 USD');
  assert.equal(matchRateText(0.8765), '88%');
  assert.equal(formatBaseline(3.456), '3');
  assert.match(promptCacheText({ hit_pct: 60, saved_usd: 0.42 }), /<\$1 saved/); // REQ-821b: money under 1 shows as <$1 (was /\$0 saved/)
  for (const text of [stakeAmount(9.99), compactNumber(999.5), compactNumber(12.34)]) assert.match(text, NO_DECIMAL, text);
});

test('compact K/M/B keep their one-decimal form (owner decision pending)', () => {
  assert.equal(compactNumber(2_500_000), '2.5M');
  assert.equal(compactNumber(1500), '1.5K');
});

test('the generated App (app shell) prints no decimals', () => {
  assert.equal(shell.percent(12.34), '12%');
  assert.equal(shell.fullNumber(1234.5), '1,235');
  assert.equal(shell.compact(12.34), '12');
  assert.equal(shell.wholeMoney(-2.5, 'USD'), '-$3');
  assert.equal(shell.integer(-2.5), '-3');
  assert.equal(shell.changeParts(12.34, { same: 'same', from_zero: 'new' }).text, '12%');
  assert.equal(shell.compact(2_500_000), '2.5M');
  assert.equal(shellMoney.amountText(0.256, 'percent'), '26%');
  assert.equal(shellMoney.amountText(1234.5, 'money', 'USD'), '1,235 USD');
});

test('REQ-821 generated documents: English money has no decimals below 1K, and a value under 1 reads <$1', () => {
  assert.equal(moneyText('USD', 104.6, 'English'), '$105');
  assert.equal(moneyText('USD', 0.4, 'English'), '<$1');
  assert.match(moneyText('USD', 23456.78, 'English'), /^\$23\.5K$/); // REQ-821b: K/M keep one decimal
});

// REQ-821 says money stays en-US in every language; documents in another language still write money in that language's notation
// (c52i41PptxMoney.test.mjs, D-C51-19). Tracked as todo until Amr picks one; it does not fail the run.
test('REQ-821 generated documents: a German or Arabic document writes money en-US', { todo: 'REQ-821 vs D-C51-19: localized document money' }, () => {
  for (const language of ['German', 'Arabic']) assert.equal(moneyText('USD', 2_500_000, language), '$2.5M', language);
});
