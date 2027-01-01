import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { closeBrowser, launch } from './dryRun.mjs';
import { vibeDialog, results } from '../walklib.mjs';

test.after(closeBrowser);

test('REQ-214: the vibe dialog locator resolves one element while a side drawer is also open', async () => {
  const page = await (await (await launch()).newContext()).newPage();
  await page.setContent('<div role="dialog" aria-label="Build: Orders"><p>drawer</p></div><div role="dialog" aria-modal="true" aria-label="Add or change features: Orders"><textarea></textarea></div>');
  assert.equal(await vibeDialog(page).count(), 1);
  assert.equal(await vibeDialog(page).locator('textarea').count(), 1);
  await page.close();
});

test('REQ-214: a results.json holding a row error makes the walk exit non-zero', () => {
  const was = process.exitCode;
  try {
    process.exitCode = 0;
    const ok = results(mkdtempSync(`${tmpdir()}/w214-`), { walk: 'x' });
    ok.rows.push({ id: 'a', rag: 'PASS' }); ok.save();
    assert.equal(process.exitCode, 0);
    const bad = results(mkdtempSync(`${tmpdir()}/w214-`), { walk: 'x' });
    bad.rows.push({ id: 'a', error: 'strict mode violation', rag: 'FAIL' }); bad.save();
    assert.equal(process.exitCode, 1);
  } finally { process.exitCode = was; }
});
