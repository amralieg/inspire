import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'frontend');
const INPUTS = ['src', 'public', 'index.html', 'vite.config.js', 'package-lock.json'];

function walk(root, rel, out) {
  const abs = path.join(root, rel);
  if (!fs.existsSync(abs)) return;
  if (fs.statSync(abs).isDirectory()) {
    for (const n of fs.readdirSync(abs).sort()) walk(root, path.join(rel, n), out);
  } else out.push(rel);
}

export function sourceHash(root = FRONTEND) {
  const files = [];
  for (const i of INPUTS) walk(root, i, files);
  const h = createHash('sha256');
  for (const f of files) h.update(`${f}\0`).update(fs.readFileSync(path.join(root, f))).update('\0');
  return h.digest('hex');
}

export const stampPath = (root = FRONTEND) => path.join(root, 'dist', 'src-hash.json');

export function checkDist(root = FRONTEND) {
  const want = sourceHash(root);
  const have = fs.existsSync(stampPath(root)) ? fs.readFileSync(stampPath(root), 'utf8').trim() : '';
  return { ok: have === want, want, have };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === '--write') {
    fs.writeFileSync(stampPath(), `${sourceHash()}\n`);
  } else {
    const r = checkDist();
    if (!r.ok) {
      console.error(`frontend/dist was not built from the current frontend/src (stamp ${r.have || 'missing'}, source ${r.want}). Run npm run build in frontend, commit dist, or set ALLOW_STALE_DIST=1.`);
      process.exit(process.env.ALLOW_STALE_DIST === '1' ? 0 : 1);
    }
  }
}
