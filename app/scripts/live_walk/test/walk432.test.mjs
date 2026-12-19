import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walk432.mjs';
const box = (verb, amt, per) => `<div data-value-box data-value-yearly><span data-value-verb>${verb}</span><span data-value-amount>${amt}</span><span data-value-period>${per}</span></div>`;
const calc = '<button data-value-box data-value-calculate>Calculate</button>';
dryRunSuite(test, assert, spec, `<input type="checkbox" aria-label="Select Uc one">${box('INCREASE REVENUE', '$15M', 'Per year')}`, [
  ['the verb is missing', `<input type="checkbox" aria-label="Select Uc one">${box('', '$15M', 'Per year')}`],
  ['the amount has no number', `<input type="checkbox" aria-label="Select Uc one">${box('SAVE', 'n/a', 'Per year')}`],
  ['the period is not Per year', `<input type="checkbox" aria-label="Select Uc one">${box('SAVE', '$2M', 'Per month')}`],
  ['no value box at all', '<input type="checkbox" aria-label="Select Uc one"><p>nothing</p>'],
], { session: '1' });
