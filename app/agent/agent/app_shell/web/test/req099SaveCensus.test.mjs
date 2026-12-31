import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const SRC = new URL('../src/', import.meta.url);
const SYNC_LOCAL = new Set(['Views.jsx']);
const LABEL = /\bSave\b/;

export function saveSites(text) {
  const out = [];
  for (const m of text.matchAll(/<(SaveButton|button)\b[\s\S]*?<\/\1>/g)) {
    if (LABEL.test(m[0].replace(/<[^>]*>/g, ' ').replace(/\{[^}]*Saving[^}]*\}/g, ' ')) || /<SaveButton/.test(m[0])) out.push(m[0]);
  }
  return out;
}
export const busyAware = (site) => /^<SaveButton/.test(site) || /<Saving\b/.test(site);

const files = readdirSync(SRC).filter((f) => f.endsWith('.jsx') && !SYNC_LOCAL.has(f));

test('REQ-099: every Save button of the App shell shows a spinner and Saving… through SaveButton or <Saving />', () => {
  let seen = 0;
  for (const f of files) {
    for (const site of saveSites(readFileSync(new URL(f, SRC), 'utf8'))) {
      seen += 1;
      assert.ok(busyAware(site), `${f}: a Save button with no busy state: ${site.slice(0, 120)}`);
    }
  }
  assert.ok(seen >= 12, `the census found ${seen} Save buttons`);
});

test('REQ-099 must-fail: a Save button that never shows busy is caught by the census', () => {
  const plain = '<button type="submit" className="btn btn--pri">Save override</button>';
  assert.equal(saveSites(plain).length, 1);
  assert.equal(busyAware(saveSites(plain)[0]), false);
  const ok = '<button type="submit" disabled={busy}>{busy ? <Saving /> : \'Save override\'}</button>';
  assert.equal(busyAware(saveSites(ok)[0]), true);
});
