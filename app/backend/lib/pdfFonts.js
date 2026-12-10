'use strict';
// REQ-503 (BUG-14b): the Noto Sans files the PDF text layer subsets are not in the App zip (10 MB workspace import limit). The installer puts them in
// the assets folder (INSPIRE_ASSETS_PATH/fonts); a source checkout reads them from frontend/src/lib/docgen/fonts.
const fs = require('fs');
const path = require('path');

const FONT_NAME = /^noto-sans[a-z0-9-]*-400-normal\.woff$/;
const SRC_DIR = path.resolve(__dirname, '..', '..', 'frontend', 'src', 'lib', 'docgen', 'fonts');
const cache = new Map();

// exportFile(workspacePath) -> Buffer or null: the caller's workspace read as the App.
async function readPdfFont(file, { assetsPath = '', srcDir = SRC_DIR, exportFile } = {}) {
  if (!FONT_NAME.test(String(file))) return null;
  const local = path.join(srcDir, file);
  if (fs.existsSync(local)) return fs.readFileSync(local);
  const folder = String(assetsPath).trim().replace(/^\/Workspace(?=\/)/, '').replace(/\/+$/, '');
  if (!folder || !exportFile) return null;
  if (!cache.has(file)) { const data = await exportFile(`${folder}/fonts/${file}`); if (data) cache.set(file, data); }
  return cache.get(file) || null;
}

module.exports = { FONT_NAME, readPdfFont };
