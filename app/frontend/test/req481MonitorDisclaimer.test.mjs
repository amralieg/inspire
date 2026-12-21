// REQ-481: the Monitor page shows a dollar figure (Discovery effort saved), so it carries the value disclaimer beside it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/pages/MonitorPage.jsx', import.meta.url), 'utf8');

test('Monitor renders the value disclaimer whenever the Discovery effort saved box shows', () => {
  assert.match(src, /import ValueDisclaimer from '\.\.\/components\/ValueDisclaimer';/);
  const at = src.indexOf('<ConsultantSavedBox');
  assert.ok(at > 0, 'saved box found');
  const before = src.slice(at - 200, at);
  assert.match(before, /monitorSaved\.amount > 0 && consultantPrefs\(\)\.enabled && <ValueDisclaimer \/>/);
});
