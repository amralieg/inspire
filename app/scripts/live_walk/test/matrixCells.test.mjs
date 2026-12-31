import test from 'node:test'; import assert from 'node:assert/strict';
import { runCells } from '../matrixCells.mjs';
const CELLS = [['desktop', 'light'], ['desktop', 'dark'], ['phone', 'light']];
const mk = () => { const res = { rows: [], save() {} }; return res; };
test('NEW-2: a cell that cannot open still leaves a FAIL row and the later cells run', async () => {
  const res = mk(), ran = [];
  await runCells(CELLS, {
    open: async (v, t) => { if (v === 'desktop' && t === 'dark') throw new Error('browser closed'); return { v, t, context: { close: async () => {} } }; },
    screens: async (c) => { ran.push(`${c.v}_${c.t}`); res.rows.push({ viewport: c.v, theme: c.t, rag: 'PASS' }); },
    res, note: () => {},
  });
  assert.deepEqual(ran, ['desktop_light', 'phone_light']);
  assert.deepEqual(res.rows.map((r) => `${r.viewport}_${r.theme}_${r.rag}`), ['desktop_light_PASS', 'desktop_dark_FAIL', 'phone_light_PASS']);
});
test('NEW-2: a failing context close does not stop the next cell', async () => {
  const res = mk(), ran = [];
  await runCells(CELLS, {
    open: async (v, t) => ({ v, t, context: { close: async () => { throw new Error('gone'); } } }),
    screens: async (c) => { ran.push(`${c.v}_${c.t}`); },
    res, note: () => {},
  });
  assert.equal(ran.length, 3);
});
