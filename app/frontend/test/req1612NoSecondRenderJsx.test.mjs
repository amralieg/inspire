import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const DEFINITION = /(?:function\*?|const|let|var)\s+(?:renderJsx|loadJsx)\b/;
const SKIP = /(^|\/)(node_modules|dist)\/|req1612[A-Za-z]*\.test\.mjs$/;

const definitionsIn = (files, read) => files.filter((f) => /\.(mjs|js|jsx|cjs|ts|tsx)$/.test(f) && !SKIP.test(f) && DEFINITION.test(read(f)));

test('REQ-1612: exactly one renderJsx/loadJsx implementation exists in the whole tree', () => {
  const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  const files = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
  const defs = definitionsIn(files, (f) => readFileSync(`${root}/${f}`, 'utf8'));
  assert.deepEqual(defs, ['app/frontend/test/tools/renderJsx.mjs']);
});

test('REQ-1612 must-fail: a second renderJsx or loadJsx definition anywhere is caught', () => {
  const def = (name) => ['async', 'function', `${name}(f) {}`].join(' ');
  const tree = { 'a/tools/renderJsx.mjs': def('loadJsx'), 'b/web/test/x.test.mjs': def('renderJsx') };
  assert.equal(definitionsIn(Object.keys(tree), (f) => tree[f]).length, 2);
  const one = { 'a/tools/renderJsx.mjs': def('loadJsx'), 'b/web/test/x.test.mjs': "import { loadJsx } from 'a'" };
  assert.equal(definitionsIn(Object.keys(one), (f) => one[f]).length, 1);
});
