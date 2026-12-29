import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const src = fs.readFileSync(path.join(root, 'src/components/BuildNext.jsx'), 'utf8');

test('REQ-104: the Build Now button itself carries the solid highlight class token, not only its hover variant', () => {
  const m = src.match(/const BUILD_NOW_BUTTON = '([^']+)'/);
  assert.ok(m, 'BUILD_NOW_BUTTON constant exists');
  const tokens = m[1].split(/\s+/);
  assert.ok(tokens.includes('bg-primary-solid'), 'bg-primary-solid is its own class token');
  assert.ok(tokens.includes('hover:bg-primary-solid-hover'));
});

test('REQ-104: Build custom does not carry the solid highlight token', () => {
  const custom = src.match(/data-build-custom[\s\S]{0,400}?className=\{?([^}\n]+)/);
  assert.ok(custom, 'Build custom button found');
  assert.ok(!custom[1].split(/[\s'"`]+/).includes('bg-primary-solid'));
});
