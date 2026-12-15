// REQ-806 (C90 docsinfo806): the 600 use case Priority chart places its labels with a grid of the obstacles, not a scan of all of them for each of
// 400 candidate spots. The grid must give the same picture as the scan did: the golden hash below was taken from the scan (HEAD before the grid).
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { portfolioChartSvg } from '../src/lib/docgen/designs/ucCharts.js';

const make = (n) => {
  let sd = 7; const rnd = () => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return sd / 0x7fffffff; };
  return Array.from({ length: n }, (_, i) => ({ id: `P${Math.floor(i / 20)}-U${i % 20}`, name: `U${i}`, score: Math.round(rnd() * 100) / 10, priorityScore: rnd() * 10, feasibility: rnd() * 10, valueScore: rnd() * 10,
    tables: Array.from({ length: 1 + Math.floor(rnd() * 9) }, (_x, k) => `t${k}`), quality: ['Excellent', 'Good', 'Fair'][i % 3], value: i % 4 ? { amount: 1e5 + rnd() * 5e6, currency: 'USD', yearly: [] } : null }));
};
const sha = (s) => crypto.createHash('sha1').update(s).digest('hex');
const GOLDEN = { 40: '979a4334d537966c5254048e3da13a9f805bf2fe', 150: '8867af9ff58c13961999f0647a7b83b4dfcd8355', 600: '09e4371608e5aa1f0411416c1ae50d391a097208' };

test('REQ-806: the matrix labels of 40, 150 and 600 use cases are placed as the scan placed them', () => {
  for (const n of [40, 150, 600]) assert.equal(sha(portfolioChartSvg('matrix', make(n))), GOLDEN[n], `${n} use cases`);
});
