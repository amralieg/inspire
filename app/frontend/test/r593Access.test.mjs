import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sourceRequestObjects } from '../src/lib/implementWizard.js';

const read = (f) => fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const WIZARD = read('pages/ImplementWizard.jsx');

// REQ-593 C1 C2: an unreadable source is never a dead end; the tables go to Request Access.
test('the unreadable tables become Request Access objects, built-in samples excluded', () => {
  assert.deepEqual(sourceRequestObjects({ tables: ['main.s.a', 'main.s.b'], builtin: ['main.s.b'] }), [{ type: 'TABLE', full_name: 'main.s.a' }]);
  assert.deepEqual(sourceRequestObjects(null), []);
});

test('every place the wizard shows the source refusal puts the Request Access button beside it', () => {
  const sites = WIZARD.match(/<SourceRefusal\b/g) || [];
  assert.equal(sites.length, 2, 'both footer sites use SourceRefusal');
  assert.doesNotMatch(WIZARD, /<p data-source-refused="" className="text-xs text-warning-fg">\{SOURCE_REFUSED_REASON\}<\/p>\s*\)/, 'no bare reason without the action');
  assert.match(WIZARD, /<RequestAccessBar objects=\{sourceRequestObjects\(/);
});

// REQ-593 W1: every choice of the Implement wizard shows an icon.
test('every radio choice of the Implement wizard carries an icon', () => {
  const skip = ['name', 'app-palette', 'app-look', 'app-access']; // `name`: LookCard, whose choice is a drawn preview
  const files = { wizard: WIZARD, build: read('components/BuildChoice.jsx') };
  const bare = [];
  for (const [name, src] of Object.entries(files)) {
    for (const block of src.split(/<label\b/).slice(1)) {
      const body = block.slice(0, block.indexOf('</label>'));
      const radio = /type="radio" name=\{?"?([\w-]+)/.exec(body);
      if (!radio || skip.includes(radio[1]) || /sr-only/.test(body)) continue;
      if (!/data-choice-icon/.test(body)) bare.push(`${name}:${radio[1]}`);
    }
  }
  assert.deepEqual(bare, []);
});
