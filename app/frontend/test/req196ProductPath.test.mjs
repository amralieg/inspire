import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import bootGuard from '../../shared/bootGuardPlugin.mjs';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const GUARD = readFileSync(at('../../shared/bootGuard.js'), 'utf8');
const INDEX = readFileSync(at('../index.html'), 'utf8');

function inlinedGuard(html) {
  const m = html.match(/<head>\s*<script>\n([\s\S]*?)<\/script>/i);
  return m ? m[1] : null;
}

function neverBlank(src) {
  const listeners = {};
  const kids = [];
  const reloads = [];
  const root = { hasChildNodes: () => kids.length > 0, appendChild: (c) => kids.push(c) };
  const el = () => ({ style: {}, children: [], setAttribute() {}, appendChild(c) { this.children.push(c); }, addEventListener() {} });
  const ctx = {
    window: { addEventListener: (t, f) => { listeners[t] = f; }, setInterval: () => 1, clearInterval() {}, location: { reload: () => reloads.push(1) } },
    document: { getElementById: () => root, body: root, createElement: el },
    sessionStorage: { getItem: () => null, setItem() {} },
    performance: { getEntriesByType: () => [], setResourceTimingBufferSize() {} },
    Date, Number, String,
  };
  vm.runInNewContext(src, ctx);
  listeners.error({ target: { tagName: 'SCRIPT' } });
  return reloads.length === 1 && kids.length === 0;
}

test('REQ-196 product path: the frontend build plugin puts the guard inline in the real index.html head, and it reloads on an aborted module load', () => {
  const out = bootGuard().transformIndexHtml.handler(INDEX);
  const inlined = inlinedGuard(out);
  assert.equal(inlined, GUARD);
  assert.equal(neverBlank(inlined), true);
});

test('REQ-196 must-fail: a guard whose failure handler does nothing leaves the page blank, and the behaviour check catches it', () => {
  const broken = GUARD.replace('if (!reloadOnce()) showMessage();', '');
  assert.notEqual(broken, GUARD);
  assert.equal(neverBlank(broken), false);
});

test('REQ-196 must-fail: an index.html without the plugin has no inline guard', () => {
  assert.equal(inlinedGuard(INDEX), null);
});
