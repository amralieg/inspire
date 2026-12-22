// REQ-393 (Amr decision, 16 Nov): the Agent page stays fully off; a deep link to #/<page>/agent lands on a real section. Runs the real
// link code (links.js canonicalHash) with the section list the shell builds, read from source; no browser needed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canonicalHash, SECTIONS } from '../src/links.js';
import { read } from './c138g24_src.mjs';

const quoted = (text) => [...text.matchAll(/'([a-z]+)'/g)].map((m) => m[1]);
const sectionSource = (layouts = read('Layouts.jsx')) => layouts.slice(layouts.indexOf('export const pageSections'), layouts.indexOf('export const decides'));
const railSource = (app = read('App.jsx')) => app.split('\n').find((l) => l.startsWith('const railOf'));
// Every section the shell can offer for a page: the page sections plus performance and genie, as the rail line lists them.
const reachable = (layouts, app) => [...new Set([...quoted(sectionSource(layouts)), ...quoted(railSource(app))])];
const menuWords = (src) => [...src.matchAll(/>([^<>{}]*[A-Za-z][^<>{}]*)</g)].map((m) => m[1].trim());
const pages = [{ id: 'p1' }, { id: 'p2' }];
const landing = (ids, hash) => canonicalHash(hash, { pages, last: 'p1', sectionsOf: () => ids });
const agentFree = (ids) => !ids.includes('agent');

// REQ-393 -------------------------------------------------------------------------------------------------------------------
test('REQ-393 must-fail: if agent were a reachable section the link would stay on it (the check sees that)', () => {
  assert.equal(landing([...reachable(read('Layouts.jsx'), read('App.jsx')), 'agent'], '#/p1/agent'), null, 'planted agent section keeps the Agent address');
});

test('REQ-393 must-keep: a deep link to the Agent section of any page falls back to a real section, never agent', () => {
  const ids = reachable(read('Layouts.jsx'), read('App.jsx'));
  for (const hash of ['#/p1/agent', '#/p2/agent', '#/p1/agent?tab=all']) {
    const next = landing(ids, hash);
    assert.ok(next && !/\/agent(\?|$)/.test(next), `${hash} -> ${next}`);
    assert.match(next.replace(/^#\//, ''), /^p[12]\/(dashboard|work)(\?|$)/, 'lands on dashboard or work');
  }
  assert.equal(landing(ids, '#/p1/work'), null, 'a real section stays where it is');
});
