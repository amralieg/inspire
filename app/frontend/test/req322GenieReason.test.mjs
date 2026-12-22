// REQ-322 / D-GENIE322: the App card names the Genie Agent that answers Ask in one line, and the build keeps both on (superseded by REQ-514: fixed App with Genie).
// Must-fail runs the real withFixedApp from a mutated copy of the module with the Genie Agent dropped from the fixed outputs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { APP_CARD, withFixedApp } from '../src/lib/implementWizard.js';

const SRC = path.resolve(import.meta.dirname, '..', 'src', 'lib', 'implementWizard.js');
let n = 0;
const mutatedWith = async (from, to) => {
  const src = fs.readFileSync(SRC, 'utf8');
  assert.ok(src.includes(from), 'mutation site exists');
  const copy = path.join(path.dirname(SRC), `__req322_${n++}_implementWizard.js`);
  fs.writeFileSync(copy, src.replace(from, to));
  try { return await import(pathToFileURL(copy).href); } finally { fs.rmSync(copy, { force: true }); }
};
const oneLine = (s) => !/\n/.test(s) && s.length < 200;

test('REQ-322 must-keep: the App card says in one line that the Genie Agent answers Ask, and the build keeps both on', () => {
  assert.match(APP_CARD.blurb, /Genie Agent that answers Ask/);
  assert.ok(oneLine(APP_CARD.blurb));
  const out = withFixedApp({ outputs: { app: false, genie_space: false, dashboard: false } }).outputs;
  assert.equal(out.app, true);
  assert.equal(out.genie_space, true);
});

test('REQ-322 must-fail: a build that leaves the Genie Agent off, or a card that stops naming it, is caught', async () => {
  const noGenie = await mutatedWith('app: true, genie_space: true } });', 'app: true } });');
  assert.notEqual(noGenie.withFixedApp({ outputs: { app: false, genie_space: false } }).outputs.genie_space, true, 'mutated build drops the Genie Agent');
  const silent = await mutatedWith('and the Genie Agent that answers Ask. Always built.', 'Always built.');
  assert.doesNotMatch(silent.APP_CARD.blurb, /Genie Agent that answers Ask/, 'mutated card says nothing about the Genie Agent');
});
