// REQ-392 (Amr, 16 Nov): the built App's menu has no Agent entry in any experience. Runs the section list the shell builds
// (pageSections in Layouts.jsx and railOf in App.jsx, read from source) and the avatar menu words; no browser needed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canonicalHash, SECTIONS } from '../src/links.js';
import { read, railSource as railSourceOf } from './c138g24_src.mjs';

const quoted = (text) => [...text.matchAll(/'([a-z]+)'/g)].map((m) => m[1]);
const sectionSource = (layouts = read('Layouts.jsx')) => layouts.slice(layouts.indexOf('export const pageSections'), layouts.indexOf('export const decides'));
const railSource = railSourceOf;
// Every section the shell can offer for a page: the page sections plus performance and genie, as the rail line lists them.
const reachable = (layouts, app) => [...new Set([...quoted(sectionSource(layouts)), ...quoted(railSource(app))])];
const menuWords = (src) => [...src.matchAll(/>([^<>{}]*[A-Za-z][^<>{}]*)</g)].map((m) => m[1].trim());
const pages = [{ id: 'p1' }, { id: 'p2' }];
const landing = (ids, hash) => canonicalHash(hash, { pages, last: 'p1', sectionsOf: () => ids });
const agentFree = (ids) => !ids.includes('agent');

// REQ-392 -------------------------------------------------------------------------------------------------------------------
test('REQ-392 must-fail: a rail that adds an agent section, or an avatar menu with an Agent word, is caught', () => {
  assert.ok(!agentFree(reachable(read('Layouts.jsx'), read('App.jsx').replace("'genie'];", "'genie', 'agent'];"))), 'planted agent in railOf is seen');
  assert.ok(!agentFree(reachable(read('Layouts.jsx').replace("'settings'];", "'settings', 'agent'];"), read('App.jsx'))), 'planted agent in pageSections is seen');
  assert.ok(menuWords(read('AvatarMenu.jsx').replace('</button>', '>Agent</button>')).some((w) => /agent/i.test(w)), 'planted Agent menu item is seen');
});

test('REQ-392 must-keep: no section the shell offers is agent, the avatar menu has no Agent word, and the real sections are kept', () => {
  const ids = reachable(read('Layouts.jsx'), read('App.jsx'));
  assert.ok(agentFree(ids), `sections: ${ids.join(', ')}`);
  for (const keep of ['dashboard', 'work', 'settings', 'genie']) assert.ok(ids.includes(keep), keep);
  const words = menuWords(read('AvatarMenu.jsx'));
  assert.ok(words.length > 0, 'the avatar menu has its normal entries');
  assert.deepEqual(words.filter((w) => /agent/i.test(w)), []);
  assert.ok(!SECTIONS.includes('agent'), 'the link code knows no agent section');
});


test('REQ-1626: railOf has its natural multi-line form and the agent plant is still seen in it', () => {
  const src = railSource();
  assert.ok(src.split('\n').length >= 3, 'railOf is a block, not one line');
  assert.ok(!agentFree(quoted(railSource(read('App.jsx').replace("'genie'];", "'genie', 'agent'];")))), 'planted agent in railOf is seen');
});
