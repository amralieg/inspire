// REQ-513 (decision, Amr on the A/B/C Start options: "non, keep current"): no build; the current Start page stays, the wireframe options
// are not shipped. Success: the Start page (LaunchPage, mounted by App) offers no layout-option picker and carries no wireframe-option
// markup; the one current layout is the only layout. (Full width is pinned by req512FullWidth / req508L6bStartHeaders.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const launch = readFileSync(new URL('../src/pages/LaunchPage.jsx', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

test('REQ-513: the Start page has no A/B/C layout-option picker', () => {
  assert.doesNotMatch(launch, /data-(start-)?(layout|variant|wireframe)/i);
  assert.doesNotMatch(launch, /\b(wireframe|layoutOption|startLayout|startVariant)\b/i);
  assert.doesNotMatch(launch, /Option [ABC]\b/);
});

test('REQ-513: App mounts the one current Start page, with no variant switch', () => {
  assert.match(app, /<LaunchPage\b/);
  assert.equal((app.match(/<LaunchPage\b/g) || []).length, 1, 'one LaunchPage mount');
  assert.doesNotMatch(app, /LaunchPage(A|B|C|Alt|Variant)\b/);
});
