const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { fileURLToPath, pathToFileURL } = require('node:url');

const RELATIVE = /((?:\bfrom|\bimport|\brequire)\s*\(?\s*)(['"])(\.\.?\/[^'"\n]*)\2/g;

const asPath = (p) => (p instanceof URL || String(p).startsWith('file:') ? fileURLToPath(p) : path.resolve(String(p)));

function absoluteImports(text, fromDir) {
  return text.replace(RELATIVE, (_, lead, q, spec) => `${lead}${q}${path.resolve(fromDir, spec)}${q}`);
}

function tempDir(prefix = 'inspire-mut-', near) {
  for (let d = near; d; d = path.dirname(d) === d ? '' : path.dirname(d)) {
    if (fs.existsSync(path.join(d, 'node_modules'))) return fs.mkdtempSync(path.join(d, 'node_modules', `.${prefix}`));
  }
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function moduleType(dir) {
  for (let d = dir; ; d = path.dirname(d)) {
    const pkg = path.join(d, 'package.json');
    if (fs.existsSync(pkg)) return JSON.parse(fs.readFileSync(pkg, 'utf8')).type || 'commonjs';
    if (path.dirname(d) === d) return 'commonjs';
  }
}

function plantCopy(real, text, name) {
  const realPath = asPath(real);
  const dir = tempDir('inspire-mut-', path.dirname(realPath));
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ type: moduleType(path.dirname(realPath)) }));
  const file = path.join(dir, name || path.basename(realPath));
  fs.writeFileSync(file, absoluteImports(text, path.dirname(realPath)));
  return { file, dir, dispose: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

async function importCopy(real, text, name) {
  const { file, dispose } = plantCopy(real, text, name);
  try { return await import(pathToFileURL(file).href); } finally { dispose(); }
}

function requireCopy(real, text, name) {
  const { file, dispose } = plantCopy(real, text, name);
  try { return require(file); } finally { dispose(); }
}

module.exports = { absoluteImports, tempDir, plantCopy, importCopy, requireCopy };
