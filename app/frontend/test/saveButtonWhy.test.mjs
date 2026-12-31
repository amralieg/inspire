// REQ-054: a disabled Save says what is missing. Every SaveButton that can be disabled passes `why`, and SaveButton shows it only while disabled.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const files = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]));

test('every SaveButton with a disabled rule names the reason', () => {
  const silent = [];
  let seen = 0;
  for (const file of files(src).filter((f) => f.endsWith('.jsx'))) {
    const text = fs.readFileSync(file, 'utf8');
    for (const m of text.matchAll(/<SaveButton\b[\s\S]*?>/g)) {
      seen += 1;
      if (/\bdisabled=/.test(m[0]) && !/\bwhy=/.test(m[0])) silent.push(`${path.relative(src, file)}: ${m[0].slice(0, 80)}`);
    }
  }
  assert.ok(seen >= 6, `found ${seen} SaveButtons`);
  assert.deepEqual(silent, []);
});

test('SaveButton shows its reason beside a disabled button and nothing when enabled or busy', async () => {
  const code = fs.readFileSync(path.join(src, 'components/SaveButton.jsx'), 'utf8');
  assert.match(code, /disabled && !busy && why/, 'the reason shows only while disabled and not busy');
  assert.match(code, /data-save-why/);
  assert.match(code, /aria-describedby=\{reason/, 'the button is described by its reason');
});
