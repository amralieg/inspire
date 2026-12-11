// REQ-664: a doc path with an empty user segment ('/Users//x') is refused with a named error, never collapsed into a path that does not exist.
// A user name with dots and plus signs still passes.
const test = require('node:test');
const assert = require('node:assert/strict');
const { docFileProblem } = require('../lib/docFiles');

const PPTX = Buffer.concat([Buffer.from([0x50, 0x4b]), Buffer.alloc(40, 1)]);
const ask = (generationPath, folder) => docFileProblem({ generationPath, folder, name: 'deck.pptx', bytes: PPTX });

test('REQ-664: an empty user segment is refused with a named error', () => {
  for (const [gen, folder] of [['/Workspace/Users//inspire_out', '/Workspace/Users//inspire_out'], ['/Workspace/Users/a@b.com/out', '/Workspace/Users/a@b.com//out']]) {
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

test('REQ-664: a pptx outside the run folder, a path with "..", or a non-zip body is refused with its own status, never saved', () => {
  const gen = '/Workspace/Users/a@b.com/inspire_out';
  assert.equal(ask(gen, '/Workspace/Users/a@b.com/other').status, 403);
  assert.equal(ask(gen, `${gen}/../x`).status, 400);
  const bad = docFileProblem({ generationPath: gen, folder: gen, name: 'deck.pptx', bytes: Buffer.from('%PDF-1.4') });
  assert.equal(bad.status, 415);
  assert.match(bad.error, /not a pptx/);
});
