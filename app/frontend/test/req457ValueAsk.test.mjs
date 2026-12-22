import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/components/MvpValuePanel.jsx', import.meta.url), 'utf8');

test('REQ-457: with no calculated value the panel asks the person to calculate it and says where the number then shows', () => {
  assert.match(panel, /export const VALUE_ASK = '[^']*Calculate value[^']*Edit[^']*'/);
  assert.match(panel, /\{none && <p data-value-ask=""[^>]*>\{VALUE_ASK\}<\/p>\}/);
});

test('REQ-457 control: the panel still shows "No value yet" and an Edit button once a value exists', () => {
  assert.match(panel, /data-value-none=""[^>]*>No value yet</);
  assert.match(panel, /\{editable && <button[\s\S]*?>Edit<\/button>\}/);
});
