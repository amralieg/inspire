'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { pieceDecisionProblem } = require('../lib/matchDecision');
const fs = require('node:fs');
const path = require('node:path');

const report = { pieces: [
  { piece_no: 1, status: 'matched' },
  { piece_no: 2, status: 'partial', known_data_option: { table: 'c.s.t', columns: ['a'] } },
  { piece_no: 3, status: 'missing' },
] };

test('REQ-578: a piece choice is refused for a piece that is not in the report, is already matched, or has no known data to use', () => {
  assert.match(pieceDecisionProblem(report, 9, 'drop'), /not in/);
  assert.match(pieceDecisionProblem(report, 1, 'drop'), /already matched/);
  assert.match(pieceDecisionProblem(report, 3, 'use_known_data'), /no known data/);
  assert.match(pieceDecisionProblem(null, 1, 'keep'), /not in/);
});

test('REQ-578: the choices a piece may take pass, and the decision route runs the check before it writes', () => {
  assert.equal(pieceDecisionProblem(report, 2, 'use_known_data'), '');
  assert.equal(pieceDecisionProblem(report, 3, 'drop'), '');
  assert.equal(pieceDecisionProblem(report, 3, 'keep'), '');
  const src = fs.readFileSync(path.join(__dirname, '../lib/matchRoutes.js'), 'utf8');
  assert.ok(src.indexOf('pieceDecisionProblem(report, pieceNo, decision)') > 0);
  assert.ok(src.indexOf('pieceDecisionProblem(report, pieceNo, decision)') < src.indexOf("INSERT INTO ${table} (session_id, input_no, piece_no, decision"));
});
