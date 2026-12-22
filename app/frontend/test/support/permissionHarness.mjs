// Renders the real PermissionRequired component (bundled with esbuild) in headless Chromium. `plant` swaps one module under
// src/components for a temp copy with its text edited, to prove a check catches the broken behaviour.
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const FRONTEND = fileURLToPath(new URL('../../', import.meta.url));
const COMPONENTS = path.join(FRONTEND, 'src/components');
const ENTRY = `
import { createRoot } from 'react-dom/client';
import PermissionRequired from ${JSON.stringify(path.join(COMPONENTS, 'PermissionRequired.jsx'))};
window.__closed = 0;
const perm = [{ statements: ['GRANT USE SCHEMA ON SCHEMA \`main\`.\`s\` TO \`builder@x\`'], instructions: [], principal: 'builder@x', why: 'Inspire needs it.' }];
createRoot(document.getElementById('root')).render(<PermissionRequired permissions={perm} onClose={() => { window.__closed += 1; }} />);
`;

export async function openPermissionDialog({ plant = null } = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'perm-harness-'));
  const swaps = new Map();
  for (const [file, [from, to]] of Object.entries(plant || {})) {
    const src = fs.readFileSync(path.join(COMPONENTS, file), 'utf8');
    if (!src.includes(from)) throw new Error(`plant target not found in ${file}`);
    const copy = path.join(tmp, file);
    // the copy lives in a temp dir: its relative imports point back at the real components
    fs.writeFileSync(copy, src.replace(from, to).replaceAll("from './", `from '${COMPONENTS}/`));
    swaps.set(file.replace(/\.(jsx|js)$/, ''), copy);
  }
  const swapPlugin = {
    name: 'plant',
    setup(b) {
      b.onResolve({ filter: /^\.\/(ModalDialog|useModal)$/ }, (a) => {
        const copy = swaps.get(a.path.slice(2));
        return copy && a.importer.startsWith(COMPONENTS) ? { path: copy } : undefined;
      });
    },
  };
  const out = await build({
    stdin: { contents: ENTRY, resolveDir: FRONTEND, loader: 'jsx' }, bundle: true, write: false, format: 'iife', jsx: 'automatic',
    nodePaths: [path.join(FRONTEND, 'node_modules')], plugins: [swapPlugin], define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent',
    loader: { '.css': 'empty' },
  });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await page.setContent('<!doctype html><div id="root"></div>');
  await page.addScriptTag({ content: out.outputFiles[0].text });
  await page.locator('[data-permission-dialog=""]').waitFor({ timeout: 10000 });
  return { page, closed: () => page.evaluate(() => window.__closed), close: async () => { await browser.close(); fs.rmSync(tmp, { recursive: true, force: true }); } };
}
