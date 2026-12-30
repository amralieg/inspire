import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const TEST = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND = path.dirname(TEST);
const SRC = path.join(FRONTEND, 'src');
const WRITES = /\b(writeFileSync|copyFileSync|cpSync|renameSync|mkdtempSync|writeFile|loadMutated|importCopy|plantCopy)\b/;
const SELF = path.basename(fileURLToPath(import.meta.url));

const mutating = () => ['', 'ui'].flatMap((sub) => fs.readdirSync(path.join(TEST, sub))
  .filter((f) => f.endsWith('.test.mjs') && !f.endsWith('.ui.test.mjs') && f !== SELF)
  .map((f) => path.join(TEST, sub, f))
  .filter((f) => { const t = fs.readFileSync(f, 'utf8'); return WRITES.test(t) && /\bsrc\b/.test(t); }));

const writesUnderSrc = (files) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'src-write-probe-'));
  const log = path.join(dir, 'writes.log');
  fs.writeFileSync(log, '');
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  try {
    spawnSync(process.execPath, ['--test', '--test-concurrency=4', '--test-reporter=dot', ...files], {
      cwd: FRONTEND, env: { ...env, NODE_OPTIONS: `${env.NODE_OPTIONS || ''} --import=${path.join(TEST, 'support', 'srcWriteProbe.mjs')}`, SRC_WRITE_PROBE_ROOT: SRC, SRC_WRITE_PROBE_LOG: log }, encoding: 'utf8', maxBuffer: 64 << 20,
    });
    return fs.readFileSync(log, 'utf8').split('\n').filter(Boolean);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
};

test('mutation tests write their planted copies outside src, so tests that scan or import src never see them', () => {
  const files = mutating();
  assert.ok(files.length >= 10, `found the mutation tests (${files.length})`);
  assert.deepEqual(writesUnderSrc(files), []);
});

test('must-fail: the probe catches a test that writes a planted copy into src', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'src-write-plant-'));
  const plant = path.join(dir, 'plant.test.mjs');
  const name = `.probe-plant-${process.pid}.mjs`;
  fs.writeFileSync(plant, `import fs from 'node:fs'; import test from 'node:test'; test('p', () => { const f = ${JSON.stringify(path.join(SRC, 'lib', name))}; fs.writeFileSync(f, ''); fs.rmSync(f); });\n`);
  try { assert.deepEqual(writesUnderSrc([plant]), [`writeFileSync lib/${name}`]); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
