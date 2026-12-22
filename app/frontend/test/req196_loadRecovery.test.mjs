import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const sandbox = { module: { exports: {} } };
vm.runInNewContext(readFileSync(new URL('../public/load-recovery.js', import.meta.url), 'utf8'), sandbox);
const { recover, KEY } = sandbox.module.exports;

function env(mounted = false) {
  const store = new Map();
  const log = { reloads: 0, messages: 0, handlers: {} };
  return {
    log,
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    reload: () => { log.reloads += 1; },
    mounted: () => mounted,
    showMessage: () => { log.messages += 1; },
    listen: (type, fn) => { log.handlers[type] = fn; },
  };
}
const assetError = { target: { tagName: 'SCRIPT', src: 'https://x/assets/a.js' } };

test('a failed module load reloads once, then shows the message and never loops', () => {
  const e = env();
  recover(e);
  e.log.handlers.error(assetError);
  assert.deepEqual([e.log.reloads, e.log.messages, e.storage.getItem(KEY)], [1, 0, '1']);
  const second = env();
  second.storage.setItem(KEY, '1');
  recover(second);
  second.log.handlers['vite:preloadError']();
  assert.deepEqual([second.log.reloads, second.log.messages], [0, 1]);
});

test('an error that is not an asset load, or a page that already mounted, is left alone', () => {
  const e = env();
  recover(e);
  e.log.handlers.error({ target: { tagName: 'IMG', src: 'x' } });
  assert.equal(e.log.reloads + e.log.messages, 0);
  const m = env(true);
  recover(m);
  m.log.handlers.error(assetError);
  assert.equal(m.log.reloads + m.log.messages, 0);
});

test('index.html loads the recovery script before the app module', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(html.indexOf('/load-recovery.js') > 0 && html.indexOf('/load-recovery.js') < html.indexOf('/src/main.jsx'));
});
