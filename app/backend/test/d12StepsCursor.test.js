const test = require('node:test');
const assert = require('node:assert/strict');
const { stepsStatement } = require('../lib/sqlInputs');

test('T-591-UI-01 the poll cursor re-reads a 5 s overlap so a late-committed earlier batch is not skipped', () => {
  const since = '2026-11-29T01:00:10.000Z';
  const s = stepsStatement('`c`.`s`.`__inspire_step`', '123', since);
  assert.match(s.sql, /last_updated > CAST\(:since AS TIMESTAMP\) - INTERVAL 5 SECONDS/);
  assert.equal(s.sql.includes(since), false, 'since must stay bound');
  assert.deepEqual(s.parameters, [{ name: 'since', value: since, type: 'STRING' }]);
});

test('T-591-UI-01 without a cursor the statement is unchanged (no overlap clause)', () => {
  const s = stepsStatement('`c`.`s`.`__inspire_step`', '123', '');
  assert.equal(s.sql.includes('INTERVAL'), false);
});

test('T-591-UI-01 the step query selects the event_id column when the table has it', () => {
  const s = stepsStatement('`c`.`s`.`__inspire_step`', '123', '');
  assert.match(s.sql, /SELECT step_id, event_id,/);
});

test('T-591-UI-01 an old __inspire_step table without event_id falls back to the old column list', async () => {
  const lib = require('../lib/sqlInputs');
  assert.equal(typeof lib.queryStepRows, 'function', 'queryStepRows missing');
  const seen = [];
  const execute = async (sql) => {
    seen.push(sql);
    if (sql.includes('event_id')) throw new Error('[UNRESOLVED_COLUMN.WITH_SUGGESTION] A column or function parameter with name `event_id` cannot be resolved.');
    return { rows: ['ok'] };
  };
  const out = await lib.queryStepRows(execute, '`c`.`s`.`__inspire_step`', '123', '');
  assert.deepEqual(out, { rows: ['ok'] });
  assert.equal(seen.length, 2);
  assert.equal(seen[1].includes('event_id'), false);
});

test('T-591-UI-01 any other query failure is not swallowed by the fallback', async () => {
  const lib = require('../lib/sqlInputs');
  assert.equal(typeof lib.queryStepRows, 'function', 'queryStepRows missing');
  await assert.rejects(() => lib.queryStepRows(async () => { throw new Error('warehouse stopped'); }, '`c`.`s`.`t`', '123', ''), /warehouse stopped/);
});

test('REQ-619 narrowing with no stored forms filters by stage only (no empty AND ())', () => {
  const s = stepsStatement('`c`.`s`.`__inspire_step`', '123', '', undefined, { stage: 'Implement Use Cases', forms: [] });
  assert.equal(s.sql.includes('()'), false);
  assert.match(s.sql, /stage_name = :stage/);
});
