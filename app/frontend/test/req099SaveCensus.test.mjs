import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const SRC = path.resolve(import.meta.dirname, '..', 'src');
const LOCAL_ONLY = new Set(['components/startWizard/DomainsStep.jsx', 'components/ConsultantHours.jsx']);
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.jsx') ? [path.join(d, e.name)] : []));

export const saveSites = (text) => [...text.matchAll(/<(SaveButton|button)\b[\s\S]*?<\/\1>/g)].map((m) => m[0])
  .filter((s) => /^<SaveButton/.test(s) || /(?:^|[>'"\s])(?:Save|Accept and save)(?:[\s<'"{]|$)/.test(s.replace(/\{[^}]*\}/g, (b) => (/['"]Save|Accept and save/.test(b) ? b : ' '))));
export const busyAware = (s) => /^<SaveButton[^>]*busy=/.test(s) || /busy \? ['"]Saving/.test(s) || /Saving…|Saving\.\.\./.test(s) && /busy|saving/.test(s);

test('REQ-099: every Save button of the Inspire UI shows a spinner or Saving… while it writes', () => {
  let seen = 0;
  for (const file of walk(SRC)) {
    const rel = path.relative(SRC, file);
    if (LOCAL_ONLY.has(rel)) continue;
    for (const site of saveSites(readFileSync(file, 'utf8'))) {
      seen += 1;
      assert.ok(busyAware(site), `${rel}: a Save button with no busy state: ${site.slice(0, 140)}`);
    }
  }
  assert.ok(seen >= 4, `the census found ${seen} Save buttons`);
});

test('REQ-099 must-fail: a Save button without a busy state is caught', () => {
  const plain = '<button type="button" onClick={save}>Save the thing</button>';
  assert.equal(saveSites(plain).length, 1);
  assert.equal(busyAware(saveSites(plain)[0]), false);
  const ok = '<SaveButton busy={busy} onClick={save}>Save the thing</SaveButton>';
  assert.equal(busyAware(saveSites(ok)[0]), true);
});
