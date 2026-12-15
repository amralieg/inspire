import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walk634dash.mjs';
const text = '<h1>Signals to decide</h1><p>Review the figures on this dashboard and decide what to do with each item in the table below today, then open the next page.</p>';
const charts = '<svg></svg><svg></svg><table><tr><td>a</td></tr></table>';
const good = `${text}${charts}`;
dryRunSuite(test, assert, spec, good, [
  ['the page is empty', '<p>hi</p>'], ['an error text is shown', good.replace('today', 'Failed to load today')], ['it shows NaN values', good.replace('the figures', 'the NaN figures')],
  ['no charts or tables show', text], ['it scrolls sideways', `${good}<div style="width:3000px;height:5px"></div>`],
], { dash: 'https://x' });
