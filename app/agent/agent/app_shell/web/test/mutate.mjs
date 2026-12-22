// Row-proof helper: import a module from the real src, or from a temp copy of src with one planted mutation (the must-fail case).
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const WEB = new URL('../', import.meta.url).pathname;
const REACT_STUB = 'export const useState = (v) => [typeof v === "function" ? v() : v, () => {}]; export const useEffect = () => {};\n';

export const realSrc = (file) => import(pathToFileURL(join(WEB, 'src', file)).href);

// Copies src (and the schema it imports) to a temp tree, replaces `from` with `to` in `file`, imports the mutated module.
export async function mutated(file, from, to) {
  const root = mkdtempSync(join(tmpdir(), 'mut-'));
  const shell = join(root, 'app_shell');
  cpSync(join(WEB, 'src'), join(shell, 'web', 'src'), { recursive: true });
  cpSync(join(WEB, '..', 'focus_spec.schema.json'), join(shell, 'focus_spec.schema.json'));
  writeFileSync(join(shell, 'web', 'src', 'react-stub.js'), REACT_STUB);
  const path = join(shell, 'web', 'src', file);
  const text = readFileSync(path, 'utf8');
  if (!text.includes(from)) throw new Error(`mutation target not found in ${file}: ${from}`);
  writeFileSync(path, text.replace(from, to).replace(/from 'react'/g, `from '${pathToFileURL(join(shell, 'web', 'src', 'react-stub.js')).href}'`));
  return import(pathToFileURL(path).href);
}
