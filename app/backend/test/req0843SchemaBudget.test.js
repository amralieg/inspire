const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

test('REQ-0843: SHOW SCHEMAS draws on the shared deadline, not a fresh budget', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const line = src.split('\n').find((l) => l.includes('listSchemasSql(req.dbHost'));
  assert.ok(line);
  assert.match(line, /Math\.max\(deadline - Date\.now\(\), 0\)/);
  assert.doesNotMatch(line, /pickerBudgetMs\(\)/);
});
