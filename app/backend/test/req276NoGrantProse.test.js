const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const LIB = path.join(__dirname, '..', 'lib');
const PROSE = /[`'"][^`'"\n]*[a-z][ ,.:]+(?:the |a )?GRANT[ .,;:][^`'"\n]*[`'"]/;

test('REQ-276: no sentence a person reads in backend/lib names a GRANT outside the Permission Required dialog', () => {
  const hits = fs.readdirSync(LIB).filter((f) => f.endsWith('.js')).flatMap((f) => fs.readFileSync(path.join(LIB, f), 'utf8').split('\n')
    .map((line, i) => [f, i + 1, line]).filter(([, , line]) => !/^\s*(\/\/|\*)/.test(line) && !/\/.*GRANT.*\/[gimsuy]*[,;.)]/.test(line) && PROSE.test(line)));
  assert.deepEqual(hits.map(([f, n]) => `${f}:${n}`), []);
});

test('REQ-276: the check catches a planted GRANT sentence and lets the statement through (must-fail / must-keep)', () => {
  assert.ok(PROSE.test("const t = 'its owner runs the GRANT.';"));
  assert.ok(!PROSE.test('const s = `GRANT SELECT ON TABLE ${t} TO ${p}`;'));
});
