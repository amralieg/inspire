// C47 pin REQ-020: archive / unarchive use cases; Active / Archived on the left panel.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ARCHIVE_VIEWS, archiveKeyOf, inArchiveView, loadArchiveMap, toggledArchive } from '../../src/lib/useCaseArchive.js';

const memory = () => {
  const data = {};
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); } };
};

test('REQ-020: archive hides a use case from Active, the Archived view lists it, unarchive restores it', () => {
  const store = memory();
  const cards = [{ No: 'N01-U01', Name: 'A' }, { No: 'N01-U02', Name: 'B' }];
  const shown = (view, map) => cards.filter((uc) => inArchiveView(view, Boolean(map[archiveKeyOf('42', uc)]))).map((uc) => uc.No);
  let map = loadArchiveMap(store);
  assert.deepEqual(shown('active', map), ['N01-U01', 'N01-U02']);
  assert.deepEqual(shown('archived', map), []);
  map = toggledArchive(map, archiveKeyOf('42', cards[0]), store);
  assert.deepEqual(shown('active', map), ['N01-U02'], 'archive hides it from Active');
  assert.deepEqual(shown('archived', map), ['N01-U01'], 'the Archived view lists it');
  assert.deepEqual(loadArchiveMap(store), { '42|N01-U01': true }, 'the choice is stored');
  map = toggledArchive(map, archiveKeyOf('42', cards[0]), store);
  assert.deepEqual(shown('active', map), ['N01-U01', 'N01-U02'], 'unarchive restores it to Active');
  assert.deepEqual(shown('archived', map), []);
});

test('REQ-020: the panel offers an Active and an Archived view and the card carries Archive / Unarchive', () => {
  assert.deepEqual(ARCHIVE_VIEWS.map((v) => [v.id, v.label]), [['active', 'Active'], ['archived', 'Archived']]);
  const page = fs.readFileSync(new URL('../../src/pages/ResultsPage.jsx', import.meta.url), 'utf8');
  assert.match(page, /ARCHIVE_VIEWS\.map\(\(view\) => \(/);
  assert.match(page, /data-archive-view=\{view\.id\}/);
  assert.match(page, /filter\(\(uc\) => inArchiveView\(archiveView, isArchivedUc\(uc\)\)\)/, 'the list follows the chosen view');
  const card = fs.readFileSync(new URL('../../src/components/UseCaseCard.jsx', import.meta.url), 'utf8');
  assert.match(card, /isArchived \? 'Unarchive use case' : 'Archive use case'/);
});
