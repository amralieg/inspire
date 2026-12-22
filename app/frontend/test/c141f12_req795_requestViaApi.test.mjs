import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../src/components/RequestAccessBar.jsx', import.meta.url), 'utf8');
const lines = src.split('\n');
const at = (re) => lines.findIndex((l) => re.test(l));

test('REQ-795: Request Access always posts through the API, and stays available after a refusal; the Permissions page only opens on its own click', () => {
  const ask = at(/onClick=\{send\}/);
  assert.ok(ask > 0);
  const guard = lines.slice(Math.max(0, ask - 6), ask).join('\n');
  assert.match(guard, /objects\.length > 0 && \(/);
  assert.doesNotMatch(guard, /!refused/);
  assert.match(src, /await requestAccessFor\(objects\)/);
  const opens = lines.filter((l) => /window\.open/.test(l));
  assert.equal(opens.length, 1);
  assert.match(opens[0], /onClick=.*noopener/);
});
