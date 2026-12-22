// REQ-664: a doc path with an empty user segment ('/Users//x') is refused with a named error, never collapsed into a path that does not exist.
// A user name with dots and plus signs still passes.
const test = require('node:test');
const assert = require('node:assert/strict');
const { docFileProblem } = require('../lib/docFiles');

const PPTX = Buffer.concat([Buffer.from([0x50, 0x4b]), Buffer.alloc(40, 1)]);
const ask = (generationPath, folder) => docFileProblem({ generationPath, folder, name: 'deck.pptx', bytes: PPTX });

test('REQ-664: an empty user segment is refused with a named error', () => {
  for (const [gen, folder] of [['/Workspace/Users//inspire_out', '/Workspace/Users//inspire_out'], ['/Workspace/Users/a@example.com/out', '/Workspace/Users/a@example.com//out']]) {
    const p = ask(gen, folder);
    assert.ok(p, `refused ${gen}`);
    assert.equal(p.status, 400);
    assert.match(p.error, /empty|user/i);
  }
});

test('REQ-664: a user name with dots and plus signs saves a pptx', () => {
  const gen = '/Workspace/Users/first.last+tag@example.com/inspire_out';
  assert.equal(ask(gen, `${gen}/acme`), null);
});

test('REQ-664: a user segment that is missing, undefined or null is refused with the named error', () => {
  for (const gen of ['/Workspace/Users/', '/Workspace/Users/undefined/inspire_out', '/Workspace/Users/null/inspire_out', '/Users/ /out']) {
    const p = ask(gen, `${gen}/acme`);
    assert.ok(p, `refused ${gen}`);
    assert.equal(p.status, 400);
    assert.match(p.error, /empty|user/i);
  }
  assert.equal(ask('/Workspace/Users/nullable@example.com/out', '/Workspace/Users/nullable@example.com/out/acme'), null);
});
