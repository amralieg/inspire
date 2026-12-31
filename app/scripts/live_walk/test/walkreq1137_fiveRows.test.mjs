import test from 'node:test'; import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { dryRunSuite } from './dryRun.mjs';

const IDS = ['008', '057', '058', '064', '069'];
for (const n of IDS) {
  test(`REQ-1137: the row walk script for REQ-${n} exists, loads and names its row, title, needed args, route and steps`, async () => {
    const file = new URL(`../walkreq${n}.mjs`, import.meta.url);
    assert.ok(existsSync(file), `walkreq${n}.mjs is missing`);
    const { spec } = await import(file.href);
    assert.equal(spec.id, `REQ-${n}`);
    assert.ok(spec.title && spec.title.length > 10);
    assert.deepEqual(spec.needs, ['page']);
    assert.equal(typeof spec.route({ page: 'p' }), 'string');
    assert.equal(typeof spec.steps, 'function');
    assert.equal(typeof spec.expect, 'function');
  });
}

const { spec: s008 } = await import('../walkreq008.mjs');
const work = (clear = '<button data-clear-queue>Clear my queue</button>', bulk = '<button>Mark all as done</button>', extra = '') =>
  `<div>${clear}<div data-clear-confirm hidden>Clear 3 records?</div>${bulk}${extra}</div><script>document.querySelector('[data-clear-queue]')&&document.querySelector('[data-clear-queue]').addEventListener('click',()=>{document.querySelector('[data-clear-confirm]').hidden=false})</script>`;
dryRunSuite(test, assert, s008, work(), [
  ['Clear my queue is missing', work('')],
  ['Clear my queue reads differently', work('<button data-clear-queue>Clear</button>')],
  ['no bulk action is offered', work('<button data-clear-queue>Clear my queue</button>', '')],
  ['an error alert is shown', work('<button data-clear-queue>Clear my queue</button>', '<button>Mark all as done</button>', '<div role=alert>boom</div>')],
], { page: 'p' });
