import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = path.join(FRONTEND, 'dist', 'assets');
const entry = fs.readFileSync(path.join(FRONTEND, 'dist', 'index.html'), 'utf8').match(/assets\/(index-[A-Za-z0-9_-]+\.js)/)[1];
const files = fs.readdirSync(ASSETS).filter((f) => f.endsWith('.js'));

test('REQ-066 split: the Genie feed lives in a later file, not the main file', () => {
  const holders = files.filter((f) => fs.readFileSync(path.join(ASSETS, f), 'utf8').includes('data-genie-feed'));
  assert.ok(holders.length > 0, 'a built file holds the Genie feed');
  assert.equal(holders.includes(entry), false, 'the Genie feed is back in the main file');
});

test('REQ-066 split: the Results and Run pages (records and use-case parts) are later files the main file loads', () => {
  const main = fs.readFileSync(path.join(ASSETS, entry), 'utf8');
  for (const name of ['ResultsPage', 'RunPage', 'RunsPage']) {
    const file = files.find((f) => f.startsWith(`${name}-`));
    assert.ok(file, `${name} has its own file`);
    assert.ok(main.includes(file), `main loads ${file} on demand`);
  }
});

test('REQ-066 never by raising the limit: no build or test sets a budget above 1,300,000 bytes', () => {
  const cfg = fs.readdirSync(FRONTEND).filter((f) => /^vite\.config\./.test(f)).map((f) => fs.readFileSync(path.join(FRONTEND, f), 'utf8')).join('\n');
  const warn = /chunkSizeWarningLimit\s*:\s*([\d_]+)/.exec(cfg);
  assert.ok(!warn || Number(warn[1].replace(/_/g, '')) * 1000 <= 1_300_000, 'the chunk warning limit was raised');
  const dir = path.join(FRONTEND, 'test');
  const tests = [dir, path.join(dir, 'ui')].flatMap((d) => fs.readdirSync(d).filter((f) => f.endsWith('.mjs')).map((f) => path.join(d, f)));
  for (const f of tests) {
    for (const m of fs.readFileSync(f, 'utf8').matchAll(/\b(?:MAIN_)?BUDGET\s*=\s*([\d_]+)/g)) {
      assert.ok(Number(m[1].replace(/_/g, '')) <= 1_300_000, `${path.basename(f)} raises the budget to ${m[1]}`);
    }
  }
});

test('REQ-066 the main file is under 1,300,000 bytes with at least 50,000 bytes of margin', () => {
  const size = fs.statSync(path.join(ASSETS, entry)).size;
  assert.ok(size <= 1_300_000 - 50_000, `the main file is ${size} bytes`);
});
