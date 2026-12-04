// C36-W10-02 (d02_16): the Marketplace source lets the person pick a share and table; Get series is sent with the period and value columns.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { seriesQuery } from '../src/lib/macroData.js';

const step = readFileSync(new URL('../src/components/value/StepMacro.jsx', import.meta.url), 'utf8');

test('C36-W10-02: a Marketplace source shows share and table choices and Get series is sent with a valid period column', () => {
  assert.match(step, /source === 'marketplace'[^\n]*<MarketplacePick/, 'the Market step shows the picker for the Marketplace source');
  assert.match(step, /data-marketplace-share/, 'a share choice');
  assert.match(step, /data-marketplace-table/, 'a table choice');
  assert.match(step, /data-marketplace-column="period_column"/, 'a period column choice');
  assert.match(step, /data-marketplace-column="value_column"/, 'a value column choice');
  assert.match(step, /ask\(1, pick\)/, 'Get series sends the picked table and columns, not only source/indicator/country');
  const q = seriesQuery({ source: 'marketplace', table: 'c.s.t', period_column: 'month', value_column: 'index' });
  assert.deepEqual([q.table, q.period_column, q.value_column], ['c.s.t', 'month', 'index']);
});

test('C36-W10-02: the Country and Indicator inputs are hidden when the source is Marketplace', () => {
  assert.match(step, /source !== 'marketplace' && <div[^\n]*>\n\s*<label[^\n]*>Country <input[\s\S]*?Indicator <input/, 'Country and Indicator show only for a non-Marketplace source');
});
