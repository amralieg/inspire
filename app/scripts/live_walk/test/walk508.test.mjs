import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walk508.mjs';
const KEYS = ['setup', 'context', 'tables', 'generation', 'domains', 'prioritization', 'implementation', 'readout'];
const COLS = [1, 2, 3, 4, 5, 6, 7, 7];
const stepper = (n) => `<ol data-run-stepper>${KEYS.slice(0, n).map((k, i) => `<li data-run-step="${k}" data-run-step-column="${COLS[i]}">${k}</li>`).join('')}</ol>`;
dryRunSuite(test, assert, spec, stepper(8), [
  ['the stepper is missing', '<p>none</p>'],
  ['only 5 phases exist', stepper(5)],
  ['the last two steps are gone', stepper(6)],
], { session: '1' });
