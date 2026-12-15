import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec, TIER_NAMES, tagOverlaps, outsideBox } from '../walk812.mjs';
const circles = (rs, lx = (i) => 30 + i * 40) => rs.map((r, i) => `<circle data-map-bubble="UC${i}" r="${r}"/><text data-map-label="UC${i}" x="${lx(i)}" y="40">UC${i}</text>`).join('');
const points = (n, tipX = (i) => 30 + i * 40) => Array.from({ length: n }, (_, i) => `<circle data-map-point data-no="${i}" cx="${30 + i * 40}" cy="100" r="12" fill="transparent" onmouseenter="tip(${i})" onmouseleave="document.querySelector('g[pointer-events=none]')?.remove()"/>`).join('');
const tipJs = (tipX) => `<script>window.tip=(i)=>{const s=document.querySelector('svg');let g=s.querySelector('g[pointer-events=none]');if(!g){g=document.createElementNS('http://www.w3.org/2000/svg','g');g.setAttribute('pointer-events','none');g.innerHTML='<rect width="80" height="26"/><text y="17">tip</text>';s.appendChild(g)}const x=(${tipX.toString()})(i);g.firstChild.setAttribute('x',x);g.lastChild.setAttribute('x',x+7)}</script>`;
const map = ({ curves = 3, dash = '6 5', names = TIER_NAMES, rs = [8, 14, 20], extra = '', labelX = (i) => 30 + i * 40, tipX = (i) => 30 + i * 40, pts = 3 } = {}) => `<section data-value-map><svg width="600" height="300">${Array.from({ length: curves }, () => `<path data-tier-curve d="M0 0" stroke-dasharray="${dash}"/>`).join('')}${names.map((n, i) => `<text x="5" y="${20 + i * 20}">${n}</text>`).join('')}${circles(rs, labelX)}${points(pts)}${extra}</svg>${tipJs(tipX)}</section>`;
dryRunSuite(test, assert, spec, map(), [
  ['the map is missing', '<p>nothing</p>'], ['a tier curve is missing', map({ curves: 2 })], ['curves are not dashed', map({ dash: '' })],
  ['a tier name is missing', map({ names: TIER_NAMES.slice(1) })], ['bubbles are all one size', map({ rs: [10, 10, 10] })],
  ['a bubble has no label', map({ extra: '<circle data-map-bubble="X" r="30"/>' })],
  ['two value tags overlap', map({ labelX: (i) => 30 + i * 8 })], ['a tooltip sticks out of the chart', map({ tipX: (i) => 560 + i * 20 })], ['a point shows no tooltip', map().replace('onmouseenter="tip(1)"', '')],
  ['there are no hoverable points', map({ pts: 0 })],
], { session: '1' });
test('tagOverlaps flags a planted overlap and passes clean boxes', () => {
  const b = (no, left) => ({ no, left, top: 0, right: left + 30, bottom: 14 });
  assert.deepEqual(tagOverlaps([b('A', 0), b('B', 40), b('C', 80)]), []);
  assert.deepEqual(tagOverlaps([b('A', 0), b('B', 20)]), [['A', 'B']]);
  assert.deepEqual(tagOverlaps([b('A', 0), b('B', 30)]), []); // touching edges are not an overlap
});
test('outsideBox flags a rect crossing the chart edge', () => {
  const c = { left: 0, top: 0, right: 100, bottom: 100 };
  assert.equal(outsideBox({ left: 10, top: 10, right: 90, bottom: 36 }, c), false);
  assert.equal(outsideBox({ left: 40, top: 10, right: 120, bottom: 36 }, c), true);
  assert.equal(outsideBox({ left: 10, top: -5, right: 50, bottom: 21 }, c), true);
});
