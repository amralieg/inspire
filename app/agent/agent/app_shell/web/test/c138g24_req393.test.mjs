// REQ-393 (Amr, REQ-392 option A): the Agent page stays fully off: no nav item, no landing, no deep link. An Agentic build opens on Work.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allSources, read } from './c138g24_src.mjs';

const OLD = (src) => new RegExp(src.match(/const OLD_SECTION = (\/.*\/);/)[1].slice(1, -1));
const rewritten = (src, hash) => hash.replace(new RegExp(OLD(src).source), '$1');

test('must-fail: a shell that renders an Agent page element is caught', () => {
  const planted = [...allSources(), ['Planted.jsx', '<section data-agent-page="">']];
  assert.deepEqual(planted.filter(([, s]) => /data-agent-page/.test(s)).map(([f]) => f), ['Planted.jsx']);
});

test('must-keep: no Agent page; a deep link to #/<page>/agent is rewritten to the page; other sections are untouched', () => {
  assert.deepEqual(allSources().filter(([, s]) => /data-agent-page/.test(s)).map(([f]) => f), []);
  const app = read('App.jsx');
  assert.equal(rewritten(app, '#/p1/agent'), '#/p1');
  assert.equal(rewritten(app, '#/p1/agent?x=1'), '#/p1?x=1');
  assert.equal(rewritten(app, '#/p1/work'), '#/p1/work');
  assert.match(app, /const screenSection = .*'work'/);
});
