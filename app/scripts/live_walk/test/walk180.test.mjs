// REQ-180: the Data Filters walk fails on a Try again button, an information_schema name, or a hit outside the scoped table.
import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walk180.mjs';
const page = (inner) => `<div data-section="data-filter"><input type="search" aria-label="Search column names">${inner}</div>`;
const hit = (t) => `<ul><li data-column-hit="region" data-scope-row="${t}">${t}.region</li></ul>`;
const note = '<p data-search-permanent role="status">The catalog c does not exist, so c.s.t cannot be searched.</p>';
dryRunSuite(test, assert, spec, page(hit('c.s.t') + note), [
  ['a Try again button shows', page(note + '<button>Try again</button>')],
  ['information_schema is named', page('<p role="alert">Table c.information_schema.columns does not exist</p>')],
  ['a hit sits outside the scoped table', page(hit('c.s.t') + hit('c.sales.orders'))],
  ['the permanent note is an alert', page('<p data-search-permanent role="alert">gone</p>')],
  ['the search is still loading', page('<p data-search-loading>Searching</p>')],
  ['there is no Data filter section', '<p>nothing</p>'],
], { catalog: 'c', schema: 's', table: 't', q: 'reg' });
test('REQ-180: the walk declares its args', () => { assert.deepEqual(spec.needs, ['catalog', 'schema', 'table', 'q']); });
