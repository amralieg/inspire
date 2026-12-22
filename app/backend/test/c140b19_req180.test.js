const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const LIB = path.join(__dirname, '..', 'lib');
const REAL = path.join(LIB, 'inspireImplement.js');
const PICKED = 'scratch_cat.sales.orders';
const MISSING = '[TABLE_OR_VIEW_NOT_FOUND] The table or view `scratch_cat`.`information_schema`.`columns` cannot be found. SQLSTATE: 42P01';

async function problems(mod) {
  const found = [];
  let thrown;
  try {
    await mod.readPickedTable(PICKED, async () => { throw Object.assign(new Error(MISSING), { statusCode: 400 }); });
  } catch (err) { thrown = err; }
  if (!thrown) found.push('missing-catalog-read-did-not-fail');
  else {
    if (/information_schema/.test(thrown.message)) found.push('error-names-the-view');
    if (!thrown.message.includes('`scratch_cat`.`sales`.`orders`')) found.push('error-does-not-name-the-picked-table');
  }
  const other = new Error('warehouse busy');
  let passed;
  try { await mod.readPickedTable(PICKED, async () => { throw other; }); } catch (err) { passed = err; }
  if (passed !== other) found.push('other-error-not-passed-through');
  if ((await mod.readPickedTable(PICKED, async () => 7)) !== 7) found.push('good-read-lost');
  return found;
}

function loadMutant(from, to) {
  const source = fs.readFileSync(REAL, 'utf8');
  assert.ok(source.includes(from), 'mutation anchor present in the real module');
  const copy = path.join(LIB, `.c140b19_req180_${process.pid}.js`);
  fs.writeFileSync(copy, source.replace(from, to));
  try { return require(copy); } finally { fs.unlinkSync(copy); delete require.cache[copy]; }
}

test('REQ-180 must-keep: a picked table in a gone catalog is named by its own name and other errors pass through', async () => {
  assert.deepEqual(await problems(require(REAL)), []);
});

test('REQ-180 must-fail: a readPickedTable that rethrows the raw view error is caught', async () => {
  const mutant = loadMutant('throw pickedTableError(err, table);', 'throw err;');
  const found = await problems(mutant);
  assert.ok(found.includes('error-names-the-view'), found.join(','));
  assert.ok(found.includes('error-does-not-name-the-picked-table'), found.join(','));
});

test('REQ-180 must-fail: a pickedTableError that rewrites every error is caught', async () => {
  const mutant = loadMutant("if (!isMissingObjectError(message) || !/information_schema/i.test(message)) return err;", '');
  assert.ok((await problems(mutant)).includes('other-error-not-passed-through'));
});
