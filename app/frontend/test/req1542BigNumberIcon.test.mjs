import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/components/ValueBigNumber.jsx', import.meta.url), 'utf8');

test('REQ-1542: the big number carries an icon like the tiles under it (option A)', () => {
  assert.match(src, /import \{[^}]*Banknote[^}]*\} from 'lucide-react'/);
  assert.match(src, /<Banknote [^>]*data-value-big-icon/);
});
