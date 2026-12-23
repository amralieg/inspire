'use strict';
// REQ-586: the one App path that publishes the split agent (two notebooks and inspire_lib.py) into one workspace folder.
// The lib must be the one both notebooks pin (INSPIRE_LIB_SHA256); a mismatch is refused before any import.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { APP_DIR } = require('./appPaths');
const { AGENT_NOTEBOOKS } = require('./inspireJobParams');
const { accessDenied } = require('./permissionError');
const { parseExactJson } = require('./exactJson');

const AGENT_LIB = 'inspire_lib.py';
const NOTEBOOK_NAMES = [AGENT_NOTEBOOKS.discover, AGENT_NOTEBOOKS.generate];
const AGENT_FILES = [...NOTEBOOK_NAMES.map((n) => `${n}.ipynb`), AGENT_LIB];
const PIN_RE = /^INSPIRE_LIB_SHA256 = "([0-9a-f]{64})"$/gm;

// The workspace turns an .ipynb in the App's source folder into a notebook object, which the App's deployed copy does not carry (ENOENT).
// The installer therefore also writes each notebook as a plain file here, which stays a file.
const AGENT_SIDECAR_DIR = 'agent_notebooks';
const sidecarName = (file) => `${AGENT_SIDECAR_DIR}/${file}.json`;

/** Where this agent file is in the App: next to the App as shipped, else the installer's plain-file copy. */
function agentFilePath(dir, file) {
  const shipped = path.join(dir, file);
  const sidecar = path.join(dir, sidecarName(file));
  return !fs.existsSync(shipped) && file.endsWith('.ipynb') && fs.existsSync(sidecar) ? sidecar : shipped;
}

/** The preview facts of a shipped notebook. The file is always a Jupyter notebook; where the installer wrote it as agent_notebooks/<name>.ipynb.json the path no longer ends in .ipynb, so the name decides, never the path. */
function notebookInfo(filePath, name) {
  const nb = parseExactJson(fs.readFileSync(filePath, 'utf8'));
  const cells = nb.cells || [];
  const kernel = nb.metadata?.kernelspec?.language || 'python';
  return {
    file: name, size: fs.statSync(filePath).size, format: 'JUPYTER', entry_count: 1,
    notebooks: [{ name, language: kernel, cell_count: cells.length, code_cells: cells.filter((c) => c.cell_type === 'code').length, markdown_cells: cells.filter((c) => c.cell_type === 'markdown').length }],
  };
}

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

function pinsOf(notebookBuf) {
  const code = (JSON.parse(notebookBuf.toString('utf8')).cells || [])
    .filter((c) => c.cell_type === 'code').map((c) => [].concat(c.source || []).join('')).join('\n');
  return [...code.matchAll(PIN_RE)].map((m) => m[1]);
}

function agentFilePath(dir, f) {
  const p = path.join(dir, f);
  const bare = path.join(dir, f.replace(/\.ipynb$/, ''));
  return f.endsWith('.ipynb') && !fs.existsSync(p) && fs.existsSync(bare) ? bare : p;
}

function notebookFormat(p) {
  const fd = fs.openSync(p, 'r');
  const head = Buffer.alloc(2);
  try { fs.readSync(fd, head, 0, 2, 0); } finally { fs.closeSync(fd); }
  return head.toString('latin1') === 'PK' ? 'DBC' : 'JUPYTER';
}

function readAgent(dir = APP_DIR) {
  const files = {};
  for (const f of AGENT_FILES) files[f] = fs.readFileSync(agentFilePath(dir, f));
  return files;
}

/** sha256 over the three agent files, so a changed notebook or lib re-publishes. */
function agentFingerprint(dir = APP_DIR) {
  const h = crypto.createHash('sha256');
  const files = readAgent(dir);
  for (const f of AGENT_FILES) h.update(f).update(files[f]);
  return h.digest('hex');
}

function checkPins(files) {
  const lib = sha256(files[AGENT_LIB]);
  const bad = NOTEBOOK_NAMES.map((n) => [n, pinsOf(files[`${n}.ipynb`])])
    .filter(([, pins]) => pins.length !== 1 || pins[0] !== lib)
    .map(([n, pins]) => `${n} pins ${pins.join(', ') || 'no INSPIRE_LIB_SHA256'}`);
  if (bad.length) throw new Error(`${AGENT_LIB} (sha256 ${lib}) does not match INSPIRE_LIB_SHA256: ${bad.join('; ')}. Nothing was published.`);
}

async function importOne(dbFetch, host, token, body) {
  const resp = await dbFetch(host, token, '/api/2.0/workspace/import', { method: 'POST', body: JSON.stringify({ ...body, overwrite: true }) });
  if (!resp.ok) throw new Error(`Publish failed for ${body.path}: ${await resp.text()}`);
}

async function publishAgent({ dbFetch, host, token, folder, dir = APP_DIR }) {
  const files = readAgent(dir);
  checkPins(files);
  const mk = await dbFetch(host, token, '/api/2.0/workspace/mkdirs', { method: 'POST', body: JSON.stringify({ path: folder }) });
  if (!mk.ok) throw new Error(`Publish failed creating ${folder}: ${await mk.text()}`);
  for (const n of NOTEBOOK_NAMES) {
    await importOne(dbFetch, host, token, { path: `${folder}/${n}`, format: 'JUPYTER', language: 'PYTHON', content: files[`${n}.ipynb`].toString('base64') });
  }
  await importOne(dbFetch, host, token, { path: `${folder}/${AGENT_LIB}`, format: 'AUTO', content: files[AGENT_LIB].toString('base64') });
  return { path: `${folder}/${AGENT_NOTEBOOKS.discover}` };
}

/** The pinned lib sha of each published notebook, or null when a notebook cannot be read: only a notebook that pins this build's lib is this build. */
async function publishedPins(dbFetch, host, token, folder) {
  const out = [];
  for (const n of NOTEBOOK_NAMES) {
    const r = await dbFetch(host, token, `/api/2.0/workspace/export?path=${encodeURIComponent(`${folder}/${n}`)}&format=JUPYTER`);
    if (!r.ok) return null;
    const pins = pinsOf(Buffer.from((await r.json()).content || '', 'base64'));
    out.push(pins.length === 1 ? pins[0] : null);
  }
  return out;
}

/**
 * REQ-1396: a signature-driven re-publish (not an explicit one) by a user without Edit on the installer's notebooks reuses the
 * published notebook only when it is this build (both notebooks pin the bundled inspire_lib.py). A different build is never run:
 * the caller is told which right the folder needs.
 */
async function publishOrReuse({ dbFetch, host, token, folder, dir = APP_DIR, explicit = false }) {
  try {
    return { ...(await publishAgent({ dbFetch, host, token, folder, dir })), reused: false };
  } catch (err) {
    if (explicit || !accessDenied(err)) throw err;
    const nb = `${folder}/${AGENT_NOTEBOOKS.discover}`;
    const st = await dbFetch(host, token, `/api/2.0/workspace/get-status?path=${encodeURIComponent(nb)}`);
    if (!st.ok || (await st.json()).object_type !== 'NOTEBOOK') throw err;
    const lib = sha256(readAgent(dir)[AGENT_LIB]);
    const pins = await publishedPins(dbFetch, host, token, folder);
    if (!pins || pins.some((p) => p !== lib)) {
      throw new Error(`The notebooks in ${folder} are not this build of go/inspire, and you do not have the Edit permission on ${folder} to update them. Ask a person with Edit on ${folder} to run the installer or republish the notebook, then try again. (${(err && err.message) || err})`);
    }
    return { path: nb, reused: true };
  }
}

/** destination_path may be the notebook path (…/inspire_discover) or its folder; return the folder. */
function agentFolderOf(p) {
  const t = String(p).replace(/\/+$/, '');
  const base = path.posix.basename(t);
  return base === AGENT_NOTEBOOKS.discover || base === AGENT_NOTEBOOKS.generate ? path.posix.dirname(t) : t;
}

module.exports = { notebookInfo, agentFilePath, AGENT_SIDECAR_DIR, agentFolderOf, publishAgent, publishOrReuse, agentFingerprint, AGENT_FILES, AGENT_LIB };
