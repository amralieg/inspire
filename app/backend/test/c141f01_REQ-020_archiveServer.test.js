const test = require('node:test');
const assert = require('node:assert/strict');
const { archiveStatement, archivedListStatement, archivedIdsOf, archiveFlagOf } = require('../lib/useCaseArchive');

const T = '`c`.`s`.`__inspire_usecases`';

test('REQ-020: archive and unarchive write one shared flag on the use case row, the id only ever bound', () => {
  const on = archiveStatement(T, '42', "N01-U01' OR 1=1", true);
  assert.equal(on.sql, `UPDATE ${T} SET user_archived = TRUE WHERE session_id = 42 AND id = :p0`);
  assert.deepEqual(on.parameters, [{ name: 'p0', value: "N01-U01' OR 1=1", type: 'STRING' }]);
  assert.match(archiveStatement(T, '42', 'N01-U01', false).sql, /SET user_archived = FALSE /);
});

test('REQ-020: the archived list reads every archived id of the run, for every person', () => {
  assert.equal(archivedListStatement(T, '42').sql, `SELECT id FROM ${T} WHERE session_id = 42 AND user_archived = TRUE ORDER BY id`);
  assert.deepEqual(archivedIdsOf([{ id: 'N01-U01' }, { id: ' ' }, { id: null }, { id: 'N02-U03' }]), ['N01-U01', 'N02-U03']);
});

test('REQ-020: only a real true or false is an archive choice (must-keep and must-fail)', () => {
  assert.deepEqual(archiveFlagOf(true), { archived: true });
  assert.deepEqual(archiveFlagOf(false), { archived: false });
  for (const bad of ['true', 1, null, undefined]) assert.ok(archiveFlagOf(bad).error, `refuses ${String(bad)}`);
});
