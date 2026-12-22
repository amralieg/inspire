import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EMPTY_LOOK } from '../src/agentView.js';

const REAL = new URL('../src/agentView.js', import.meta.url);
const SRC = fs.readFileSync(REAL, 'utf8');
const META = [{ id: 'region', type: 'multi_select' }];
const TURN = [{ type: 'filter', filter: 'region', values: ['East'] }, { type: 'sort', target: 'records', key: 'value', dir: 'desc' }];
const CHIP = [{ type: 'open_record', page: 'n01_u05', record_key: 'k1' }];

async function load(src, tag) {
  if (src === SRC) return import(REAL.href);
  const copy = new URL(`../src/_req030_${tag}.js`, import.meta.url);
  fs.writeFileSync(copy, src);
  try { return await import(copy.href); } finally { fs.unlinkSync(copy); }
}

function controls(mod) {
  const next = mod.applyActions({ state: null, look: EMPTY_LOOK }, TURN, META);
  const chip = mod.applyActions({ state: null, look: EMPTY_LOOK }, CHIP, META);
  return JSON.stringify(next.state?.sel) === JSON.stringify({ region: ['East'] })
    && next.look?.sorts?.records?.dir === 'desc'
    && chip.route.startsWith('#/n01_u05') && chip.open?.recordKey === 'k1';
}

test('REQ-030 must-keep: a Genie turn filters and sorts the page and a next-step chip opens the record', async () => {
  assert.equal(controls(await load(SRC, 'real')), true);
});

test('REQ-030 must-fail: a shell that ignores Genie filter actions is caught', async () => {
  const deaf = SRC.replace("if (a.type === 'filter') state = setSelection(state, a.filter, a.values);", "if (a.type === 'filter') state = state;");
  assert.notEqual(deaf, SRC);
  assert.equal(controls(await load(deaf, 'deaf')), false);
});
