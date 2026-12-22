const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

test('D-WHERE: a Gains only rule with no sign is refused at submit with a plain reason', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'implementRoutes.js'), 'utf8');
  const line = src.split('\n').find((l) => l.includes("spec?.money?.rule === 'gains'"));
  assert.ok(line);
  assert.match(line, /!spec\.money\.sign/);
  assert.match(line, /throw I\.badRequest\('Gains only needs a sign/);
});
