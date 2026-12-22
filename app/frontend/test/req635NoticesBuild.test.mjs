import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const scripts = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).scripts;

test('REQ-635: every build regenerates the third-party notices before bundling', () => {
  assert.match(scripts.prebuild || '', /scripts\/thirdPartyNotices\.mjs \./);
});
