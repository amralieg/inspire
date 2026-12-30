import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/pages/ImplementPage.jsx', import.meta.url), 'utf8');
const header = src.slice(src.indexOf('<header data-pinned-name'), src.indexOf('<header data-pinned-name') + 3000);

test('REQ-145: the title wraps to two lines and carries the whole name as its tooltip', () => {
  assert.match(header, /<h2 className="line-clamp-2 break-words[^"]*" title=\{item\.name\}>/);
});

test('REQ-145: the version is its own non-wrapping span in the wrapping meta row', () => {
  assert.match(header, /data-use-case-meta="" className="[^"]*flex-wrap/);
  assert.match(header, /<span className="whitespace-nowrap font-mono">· v\{latest\.spec_version\}<\/span>/);
});

test('REQ-145: the action buttons wrap onto a new row instead of overlapping', () => {
  assert.match(src, /const HEADER_ACTIONS = '[^']*flex-wrap/);
  assert.match(header, /<div className=\{HEADER_ACTIONS\}>/);
});
