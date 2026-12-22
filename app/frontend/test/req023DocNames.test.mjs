import { test } from 'node:test';
import assert from 'node:assert/strict';
import { docNamesOf } from '../src/lib/useCaseFields.js';

test('REQ-023: the PDF and deck names follow the user rename, else the catalogue name', () => {
  assert.deepEqual(docNamesOf([{ Name: 'Catalogue Name', user_use_case_name: 'My Rename' }, { Name: 'Plain Name' }]), ['My Rename', 'Plain Name']);
});
