// REQ-189 walks: rebuild, Build MVP, generated App, Genie, vibe. Each spec passes a good fixture and fails a planted bad page (missing element, error alert); a console error fails the row through rag().
import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite, logOn, expectOn } from './dryRun.mjs'; import { rag } from '../rowwalk.mjs';
import { spec as rebuild } from '../walkrebuild.mjs'; import { spec as buildMvp } from '../walkbuildmvp.mjs'; import { spec as genApp } from '../walkgenapp.mjs';
import { spec as genie } from '../walkgenieapp.mjs'; import { spec as vibe, WORDS } from '../walkvibe.mjs'; import { spec as vibeApp, WORD } from '../walkvibeapp.mjs';
const a = { session: 's1' };
const tile = (id, link = true) => `<li data-asset-tile="${id}">${id} Running ${link ? '<a href="/x">Open</a>' : ''}</li>`;
const tiles = (skip, noLink) => `<ul data-asset-tiles>${['app', 'dashboard', 'genie_space', 'alert', 'notebook', 'job'].filter((i) => i !== skip).map((i) => tile(i, i !== noLink)).join('')}</ul>`;
const feat = (inner) => `<div data-vibe-features-dialog>${inner}</div>`;
const err = '<p role="alert">crash</p>';

const rebuildGood = feat('<div data-vibe-box="mvp"></div><button data-rebuild>Rebuild</button>');
dryRunSuite(test, assert, rebuild, rebuildGood, [
  ['the dialog is not open', '<p>nothing</p>'], ['the MVP box is missing', feat('<button data-rebuild>Rebuild</button>')], ['the Rebuild button is missing', feat('<div data-vibe-box="mvp"></div>')],
  ['Rebuild is disabled with no reason', feat('<div data-vibe-box="mvp"></div><button data-rebuild disabled>Rebuild</button>')], ['an error alert shows', feat(`<div data-vibe-box="mvp"></div><button data-rebuild>Rebuild</button>${err}`)],
], a);
test('REQ-189-REBUILD: a disabled Rebuild with a reason passes', async () => {
  assert.deepEqual(await expectOn(rebuild, feat('<div data-vibe-box="mvp"></div><button data-rebuild disabled>Rebuild</button><p data-rebuild-waits>Waits</p>'), a), []);
});

const buildPage = `${tiles()}<div data-mvp-progress>progress</div>`;
dryRunSuite(test, assert, buildMvp, buildPage, [
  ['Review offers no Build MVP', buildPage, { offered: 0 }], ['the tiles are missing', '<div data-mvp-progress>p</div>'], ['one tile is missing', `${tiles('job')}<div data-mvp-progress>p</div>`],
  ['the progress panel is missing', tiles()], ['an error alert shows', buildPage + err],
], { ...a, offered: 3 });

dryRunSuite(test, assert, genApp, tiles(), [['the App tile is missing', tiles('app')], ['the App tile has no link', tiles('', 'app')], ['an error alert shows', tiles() + err]], a);
dryRunSuite(test, assert, genie, `${tiles()}<div data-genie-feed></div>`, [
  ['the Genie tile is missing', `${tiles('genie_space')}<div data-genie-feed></div>`], ['the Genie tile has no link', `${tiles('', 'genie_space')}<div data-genie-feed></div>`],
  ['the feed is missing', tiles()], ['an error alert shows', `${tiles()}<div data-genie-feed></div>${err}`],
], a);
const vibeGood = feat(`<section aria-label="Changes waiting"><ul><li>${WORDS}</li></ul></section>`);
dryRunSuite(test, assert, vibe, vibeGood, [
  ['the dialog is not open', '<p>x</p>'], ['Changes waiting is missing', feat('<p>x</p>')], ['the vibe is not listed', feat('<section aria-label="Changes waiting"><ul></ul></section>')], ['an error alert shows', feat(`<section aria-label="Changes waiting">${WORDS.replace('bar chart', 'bar chart')}</section>${err}`)],
], a);

test('REQ-189 rows: a console error or page error on an otherwise good page is FAIL', async () => {
  assert.equal(rag([], await logOn('<p>ok</p>')), 'PASS');
  assert.equal(rag([], await logOn('<script>console.error("boom")</script>')), 'FAIL');
  assert.equal(rag([], await logOn('<script>throw new Error("boom")</script>')), 'FAIL');
  assert.equal(rag(['x'], await logOn('<p>ok</p>')), 'FAIL');
});

const appPage = (t, extra = '') => `<header><h1>${t}</h1></header>${extra}`;
dryRunSuite(test, assert, vibeApp, appPage(`Sales ${WORD}`), [
  ['the title lacks the vibe word', appPage('Sales')], ['the App has no title', '<p>x</p>'], ['an error alert shows', appPage(`Sales ${WORD}`, err)],
], a);
test('REQ-189-VIBE-APP: the word to look for follows --vibe-word', async () => {
  assert.deepEqual(await expectOn(vibeApp, appPage('Sales Wombat'), { ...a, 'vibe-word': 'wombat' }), []);
  assert.ok((await expectOn(vibeApp, appPage(`Sales ${WORD}`), { ...a, 'vibe-word': 'wombat' })).length > 0);
});
