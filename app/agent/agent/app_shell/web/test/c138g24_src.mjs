// c138g24 helper: read shell source and kinds.json so row guards run without a browser.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export const srcDir = join(here, '..', 'src');
export const read = (name) => readFileSync(join(srcDir, name), 'utf8');
export const kinds = () => JSON.parse(readFileSync(join(here, '..', '..', 'kinds.json'), 'utf8'));
export const allSources = () => readdirSync(srcDir).filter((f) => /\.jsx?$/.test(f)).map((f) => [f, read(f)]);
// The words the avatar menu hard-codes (JSX text and string literals), the entries a person can read.
export const words = (src) => [...src.matchAll(/>([^<>{}]*[A-Za-z][^<>{}]*)</g)].map((m) => m[1].trim());
export const railSource = (app = read('App.jsx')) => { const at = app.indexOf('const railOf'); return app.slice(at, app.indexOf('\n};', at) + 3); };
