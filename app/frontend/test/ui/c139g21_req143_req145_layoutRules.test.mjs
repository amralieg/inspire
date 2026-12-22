// REQ-143 (progress drawer overlays the page, never pushes it) and REQ-145 (use case header: two-line title, version on the domain line, wrapping buttons).
// c139g21: the browser walks live in req143_req145_buildPolish.ui.test.mjs (needs npm ci). These rules run on the real source of the layout code and each
// has a planted must-fail mutant, so they run without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const SRC = readFileSync(new URL('../../src/pages/ImplementPage.jsx', import.meta.url), 'utf8');
const DRAWER = readFileSync(new URL('../../src/components/DrawerShell.jsx', import.meta.url), 'utf8');

const classOf = (src, marker) => {
  const m = src.match(new RegExp(`${marker}[^>]*className="([^"]*)"`));
  return m ? m[1].split(/\s+/) : [];
};

function check143({ page, drawer }) {
  const dock = classOf(page, 'data-progress-dock=""');
  assert.ok(dock.includes('md:fixed'), 'the dock floats (fixed), it is not in the page flow');
  assert.ok(dock.includes('md:end-0') && dock.includes('md:z-30'), 'the dock sits on the end edge above the page');
  assert.ok(!/paddingInlineEnd|setProgressPad|progressPad/.test(page), 'the page never reserves end padding for the drawer');
  assert.ok(/dock = null/.test(drawer) && /createPortal\(/.test(drawer), 'the drawer is portaled into the dock, not rendered inside the page');
}

function check145(page) {
  const h2 = page.match(/<h2 className="([^"]*)" title=\{item\.name\}>/);
  assert.ok(h2 && h2[1].split(/\s+/).includes('line-clamp-2'), 'the title wraps to two lines and carries the full name as a tooltip');
  const meta = page.match(/data-use-case-meta=""[^\n]*\n([\s\S]*?)<ImplementStatusBadge/);
  assert.ok(meta && /whitespace-nowrap font-mono">· v\{latest\.spec_version\}/.test(meta[1]), 'the version stays on one line inside the domain line');
  assert.ok(classOf(page, 'data-use-case-meta=""').includes('flex-wrap'), 'the domain line wraps instead of overflowing');
  const actions = page.match(/const HEADER_ACTIONS = '([^']*)'/);
  assert.ok(actions && actions[1].split(/\s+/).includes('flex-wrap') && actions[1].split(/\s+/).includes('gap-1.5'), 'the header buttons wrap with a gap, so they never overlap');
}

test('REQ-143 must-keep: the progress drawer is a fixed overlay dock and the page reserves no space for it', () => check143({ page: SRC, drawer: DRAWER }));

test('REQ-143 must-fail: an in-flow dock, or end padding for the drawer, is caught', () => {
  assert.throws(() => check143({ page: SRC.replace('md:fixed', 'md:static'), drawer: DRAWER }), assert.AssertionError);
  assert.throws(() => check143({ page: SRC.replace('<header data-pinned-name=""', '<header style={{ paddingInlineEnd: 400 }} data-pinned-name=""') + ' progressPad', drawer: DRAWER }), assert.AssertionError);
  assert.throws(() => check143({ page: SRC, drawer: DRAWER.replace(/createPortal\(/g, 'wrap(') }), assert.AssertionError);
});

test('REQ-145 must-keep: the use case header wraps the title to two lines, keeps the version on the domain line and wraps the buttons', () => check145(SRC));

test('REQ-145 must-fail: a one-line truncated title, a wrapping version, or non-wrapping buttons are caught', () => {
  assert.throws(() => check145(SRC.replace('className="line-clamp-2 break-words text-lg', 'className="truncate text-lg')), assert.AssertionError);
  assert.throws(() => check145(SRC.replace('whitespace-nowrap font-mono">· v{latest', 'font-mono">· v{latest')), assert.AssertionError);
  assert.throws(() => check145(SRC.replace("const HEADER_ACTIONS = 'flex w-full flex-wrap", "const HEADER_ACTIONS = 'flex w-full")), assert.AssertionError);
});
