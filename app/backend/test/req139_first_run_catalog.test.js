const test = require('node:test');
const assert = require('node:assert/strict');
const { firstRunList } = require('../lib/inspireFeedback');

test('REQ-139: a missing table or a missing catalog is the first-run empty list, any other error is not', () => {
  const empty = { rows: [], truncated: false, first_run: true };
  assert.deepEqual(firstRunList(new Error('[TABLE_OR_VIEW_NOT_FOUND] The table cannot be found')), empty);
  assert.deepEqual(firstRunList(new Error('[NO_SUCH_CATALOG_EXCEPTION] Catalog gone')), empty);
  assert.equal(firstRunList(new Error('PERMISSION_DENIED: cannot read')), null);
});
