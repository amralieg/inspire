const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const DM = require('../lib/dataManagement');

test('REQ-180: a column search over a gone catalog names the picked table, never information_schema', () => {
  const gone = new Error('[TABLE_OR_VIEW_NOT_FOUND] The table or view `gone`.`information_schema`.`columns` cannot be found. SQLSTATE: 42P01');
  assert.equal(DM.catalogGone(gone), true);
  assert.equal(DM.catalogGone(new Error('[PERMISSION_DENIED] no access')), false);
  const line = DM.goneCatalogLine('gone', ['gone.sales.orders']);
  assert.match(line, /gone\.sales\.orders/);
  assert.doesNotMatch(line, /information_schema/);
});

test('REQ-180: the column search route answers with the gone-catalog line and the DataFilters note has no Try again', () => {
  const route = fs.readFileSync(path.join(__dirname, '../implementRoutes.js'), 'utf8');
  assert.match(route, /missing\.push\(DM\.goneCatalogLine\(catalog, picks\)\)/);
  const ui = fs.readFileSync(path.join(__dirname, '../../frontend/src/components/DataFilters.jsx'), 'utf8');
  assert.match(ui, /data-search-missing=""><PlainMessage role="status"[^\n]*text=\{line\}/);
});

test('REQ-376: one click on Link writes the pair at once and the dialog has no Add link or Done step', () => {
  const src = fs.readFileSync(path.join(__dirname, '../../frontend/src/components/RelationshipsSection.jsx'), 'utf8');
  assert.match(src, /const linkPicked = \(\) => \{\s*commitLinks\(\[/);
  assert.match(src, /aria-label="Link"[^\n]*onClick=\{onLink\}/);
  assert.doesNotMatch(src, />\s*Add link\s*</);
  assert.doesNotMatch(src, />\s*Done\s*</);
});
