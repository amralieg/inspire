// C38 d02_5: the Data step counts and access marks agree with Classify.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { usableChosen } from '../src/lib/startWizard.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('RC7W-W7-12: an unreadable ticked catalog adds 0 tables to the Data step count and Next stays off when it is the only pick', () => {
  assert.deepEqual(usableChosen(['a', 'b.s', 'b.s.t', 'c'], ['b', 'c']), ['a'], 'picks under a catalog the person cannot read are dropped');
  assert.deepEqual(usableChosen(['locked', 'locked.s'], ['locked']), [], 'the only pick unreadable: nothing usable');
  const data = read('../src/components/startWizard/DataStep.jsx');
  assert.match(data, /const ready = choice === DATA_CHOOSE && usable\.length > 0/, 'Next needs a usable pick');
  const wiz = read('../src/components/startWizard/StartWizard.jsx');
  assert.match(wiz, /useTableCount\(apiFetch, settings\.warehouseId, [^\n]*usableChosen\(/, 'the count adds up readable picks only');
});

test('C36-W8-03: the step count names readable tables', () => {
  assert.match(read('../src/components/startWizard/DataStep.jsx'), /plural\(count, 'table'\)\} you can read/);
});

test('C36-W11-03: a catalog with unknown access never reads Accessible', () => {
  const grid = read('../src/components/startWizard/CatalogGrid.jsx');
  assert.match(grid, /const unknown = app === null && person && type === 'CATALOG'/);
  assert.match(grid, /accessible = app === true \|\| \(app == null && person && !unknown\)/);
  assert.match(grid, /row\.unknown \? \([\s\S]{0,300}Checking access/);
});

test('C87-593A-REFUSAL: a row the person cannot read is never Accessible, whatever the App reads', () => {
  const grid = read('../src/components/startWizard/CatalogGrid.jsx');
  assert.match(grid, /const app = person \? appRead : false;/, 'the App probe counts only for a row the person can read');
  assert.match(grid, /need: person \? \['inspire'\] : appRead === true \? \['person'\]/, 'only the person is asked when the App already reads it');
  assert.match(grid, /data-grid-ask[\s\S]{0,160}for \{GRANT\.TABLE\}/, 'a refused table says who to ask for SELECT');
});
