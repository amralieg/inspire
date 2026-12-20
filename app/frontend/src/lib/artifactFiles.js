import { parseApiErrorMessage } from './ucPermissionErrors.js';

const HIDDEN_EXTENSIONS = ['.json', '.jsonl'];
const CATALOG_JSON_NAME = /-dbx_inspire(_[a-z]{2})?\.json$/;

export function visibleArtifactFiles(files) {
  return (Array.isArray(files) ? files : []).filter((file) => {
    if (!file || file.is_directory) return Boolean(file);
    const name = String(file.name || file.path || '').toLowerCase();
    return CATALOG_JSON_NAME.test(name) || !HIDDEN_EXTENSIONS.some((ext) => name.endsWith(ext));
  });
}

const QUICK_ACCESS_EXTENSIONS = ['pdf', 'csv', 'xlsx', 'xls'];
const EXCEL_EXTENSIONS = ['xlsx', 'xls'];

export function fileExtension(file) {
  const name = String(file?.name || '').toLowerCase();
  return name.includes('.') ? name.split('.').pop() : '';
}

const TEXT_PREVIEW_EXTENSIONS = ['md', 'json'];

export function fileActions(file) {
  const ext = fileExtension(file);
  return { preview: QUICK_ACCESS_EXTENSIONS.includes(ext) || TEXT_PREVIEW_EXTENSIONS.includes(ext), open: ext === 'pdf' };
}

export function fileSizeText(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n < 1024) return `${Math.round(n)} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

const TYPE_NAMES = {
  pdf: 'PDF', xlsx: 'Excel', xls: 'Excel', csv: 'CSV', pptx: 'PowerPoint', ppt: 'PowerPoint', docx: 'Word', doc: 'Word', md: 'Markdown', json: 'JSON',
  txt: 'Text', log: 'Log', png: 'Image', jpg: 'Image', jpeg: 'Image', svg: 'Image', ipynb: 'Notebook', py: 'Python', sql: 'SQL', html: 'HTML', zip: 'Zip',
};

// The kind of a listed item in plain words: Folder, a known document type, or the upper-case extension.
export function fileTypeText(file) {
  if (file?.is_directory) return 'Folder';
  const ext = fileExtension(file);
  return TYPE_NAMES[ext] || (ext ? ext.toUpperCase() : 'File');
}

const modifiedMs = (file) => {
  const n = Number(file?.modified_at);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

// The created date from the listing's modified time (empty when the listing gave none).
export function fileDateText(file) {
  const ms = modifiedMs(file);
  return ms ? new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
}

// Folders first (listing order kept), then files newest first; a file with no time goes last in its listing order.
export function filesNewestFirst(files) {
  const list = Array.isArray(files) ? files : [];
  const folders = list.filter((f) => f && f.is_directory);
  const rest = list.filter((f) => f && !f.is_directory).map((f, i) => ({ f, i }));
  rest.sort((a, b) => (modifiedMs(b.f) - modifiedMs(a.f)) || (a.i - b.i));
  return [...folders, ...rest.map((x) => x.f)];
}

// True when any listed file is the run's strategy document (a PDF whose name says strategy).
export const hasStrategyDocument = (files) => (Array.isArray(files) ? files : [])
  .some((f) => f && !f.is_directory && fileExtension(f) === 'pdf' && /strateg/i.test(String(f.name || '')));

export async function fileProblemText(action, name, resp) {
  let why = resp ? `the workspace answered ${resp.status}` : 'the App did not answer';
  if (resp) {
    const body = await resp.json().catch(() => null);
    const said = parseApiErrorMessage(String(body?.error || body?.message || '')).trim();
    if (said) why = said.length > 200 ? `${said.slice(0, 200)}…` : said;
  }
  return `go/inspire could not ${action} ${name}: ${why}${/[.!?…]$/.test(why) ? '' : '.'}`;
}

export const PREVIEW_ROWS = 5000;
export const PREVIEW_PAGE_ROWS = 50;
export const EXCEL_UNREADABLE = 'go/inspire could not read this Excel file. Download it instead.';
export const JSON_UNREADABLE = 'go/inspire could not read this JSON file. Download it instead.';
export const TEXT_PREVIEW_CHARS = 200000;
export const EXCEL_OLD_FORMAT = 'go/inspire previews .xlsx files only. Download this .xls file instead.';

function cellText(cell) {
  if (cell == null) return '';
  if (cell instanceof Date) return Number.isNaN(cell.getTime()) ? '' : cell.toISOString().slice(0, 10);
  return String(cell);
}

export function sheetPreview(rows) {
  const list = Array.isArray(rows) ? rows : [];
  return {
    headers: (list[0] || []).map(cellText),
    rows: list.slice(1, PREVIEW_ROWS + 1).map((row) => (Array.isArray(row) ? row : []).map(cellText)),
    totalRows: Math.max(0, list.length - 1),
  };
}

export function csvRows(text) {
  const s = String(text ?? '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const endCell = () => { row.push(cell.trim()); cell = ''; };
  const endRow = () => {
    endCell();
    if (row.some((c) => c !== '')) rows.push(row);
    row = [];
  };
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"' && s[i + 1] === '"') { cell += '"'; i += 1; } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') endCell();
    else if (ch === '\n') endRow();
    else if (ch === '\r') { if (s[i + 1] !== '\n') endRow(); } else cell += ch;
  }
  if (cell !== '' || row.length) endRow();
  return rows;
}

export const csvPreview = (text) => sheetPreview(csvRows(text));

export function previewGrid(preview) {
  const taken = new Set();
  const headers = preview?.headers || [];
  const wide = Math.max(headers.length, ...(preview?.rows || []).map((cells) => cells.length));
  const columns = Array.from({ length: wide }, (_, i) => headers[i]).map((header, i) => {
    const name = String(header ?? '').trim() || `Column ${i + 1}`;
    let label = name;
    for (let n = 2; taken.has(label); n += 1) label = `${name} (${n})`;
    taken.add(label);
    return { key: `h:${label}`, label, at: i };
  });
  const rows = (preview?.rows || []).map((cells, r) => Object.fromEntries([['#', r + 1], ...columns.map((c) => [c.key, cells[c.at] ?? ''])]));
  return { columns, rows };
}

// Every file of the artifact tree: the root listing plus the listed contents of each folder that has been opened.
export function artifactTreeFiles(rootFiles, tree) {
  const out = [];
  const walk = (files) => {
    for (const file of Array.isArray(files) ? files : []) {
      if (!file) continue;
      if (file.is_directory) walk(tree?.[file.path]?.files);
      else out.push(file);
    }
  };
  walk(rootFiles);
  return out;
}

// REQ-621 / RC11J-W3-02: the App saves a run's documents into `docs_<session id>` under the run folder (backend docs/save), so the folder of one
// business can hold several runs' files. A file in another run's docs folder is not listed; every other file (the agent's outputs) stays.
export const sessionDocsFolder = (generationPath, sessionId) => `${String(generationPath || '').replace(/\/+$/, '')}/docs_${sessionId}`;
// C70-DOCS-WSLIST-404: a run that made no documents has no docs_<id> folder, and listing it answers 404. The folder is asked for only when the
// run folder's own listing shows it; the path returned is the listed one (the same spelling the server resolved).
export const sessionDocsFolderListed = (rootFiles, sessionId) => {
  const hit = (Array.isArray(rootFiles) ? rootFiles : []).find((f) => f && f.is_directory && String(f.name || String(f.path || '').split('/').pop()) === `docs_${sessionId}`);
  return hit ? hit.path : '';
};
// The demo never asks the workspace: its bundle was recorded with the docs_<id> list, so the demo asks for that one path and the bundle answers it.
export const docsFolderToList = ({ generationPath, rootFiles, sessionId, showcase }) => (showcase ? sessionDocsFolder(generationPath, sessionId) : sessionDocsFolderListed(rootFiles, sessionId));
export const sessionOwnFiles = (files, sessionId) => (Array.isArray(files) ? files : []).filter((f) => {
  const m = /\/docs_(\d+)(?:\/[^/]+)?$/.exec(String(f?.path || ''));
  return !m || m[1] === String(sessionId);
});

export function quickAccessFiles(files) {
  const shown = (Array.isArray(files) ? files : [])
    .filter((file) => file && !file.is_directory && QUICK_ACCESS_EXTENSIONS.includes(fileExtension(file)));
  if (!shown.some((file) => EXCEL_EXTENSIONS.includes(fileExtension(file)))) return shown;
  return shown.filter((file) => fileExtension(file) !== 'csv');
}

function indentJson(text) {
  let out = '';
  let depth = 0;
  let quoted = false;
  const line = () => `\n${'  '.repeat(depth)}`;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      out += ch;
      if (ch === '\\') { out += text[i + 1] ?? ''; i += 1; } else if (ch === '"') quoted = false;
    } else if (ch === '"') {
      out += ch;
      quoted = true;
    } else if (ch === '{' || ch === '[') {
      const close = ch === '{' ? '}' : ']';
      const next = text.slice(i + 1).search(/\S/);
      if (next >= 0 && text[i + 1 + next] === close) { out += ch + close; i += 1 + next; } else { depth += 1; out += ch + line(); }
    } else if (ch === '}' || ch === ']') {
      depth -= 1;
      out += line() + ch;
    } else if (ch === ',') {
      out += ch + line();
    } else if (ch === ':') {
      out += ': ';
    } else if (!/\s/.test(ch)) {
      out += ch;
    }
  }
  return out;
}

export function textPreview(ext, raw) {
  let text = String(raw ?? '').replace(/^\uFEFF/, '');
  if (ext === 'json') {
    try {
      JSON.parse(text);
    } catch {
      return { type: 'error', message: JSON_UNREADABLE };
    }
    text = indentJson(text);
  }
  const cut = text.length > TEXT_PREVIEW_CHARS;
  return { type: ext === 'md' ? 'markdown' : 'json', text: cut ? text.slice(0, TEXT_PREVIEW_CHARS) : text, totalChars: text.length, cut };
}

// C28 (REQ-570): the overall documents of a run, by format. Excel, PDF and PowerPoint; a deck or brief the wizard made for one use case (docgen names
// those `<business>_deck_<id>` / `<business>_brief_<id>`) is a use case document. C72-INFOGRAPHIC-NOT-IN-DOCLIST (REQ-574): the infographics the wizard
// saved (one per use case, `<id> <name>_infograph_en.pdf`) get their own "Infographics" row, shown only when there are some, so each can be downloaded.
export const OVERALL_DOC_FORMATS = [
  { id: 'xlsx', label: 'Excel', extensions: ['xlsx', 'xls'] },
  { id: 'pdf', label: 'PDF', extensions: ['pdf'] },
  { id: 'pptx', label: 'PowerPoint', extensions: ['pptx'] },
];
const INFOGRAPH_NAME = /_infograph_/i; // the generator's `<id> <name>_infograph_<lang>.pdf`; any other name with infograph stays hidden as before
const ANY_INFOGRAPH = /infograph/i;
const INFOGRAPHIC_FORMAT_ROW = (files) => ({ id: 'infographic', label: 'Infographics', extensions: [], files });
const safeId = (id) => String(id ?? '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);

// C72-INFOGRAPHIC-NOT-IN-DOCLIST (REQ-574): the overall rows leave out a use case's own files (the infographic, deck, brief), so the use case's row of the
// Documents panel lists them by name. A file is the use case's when its name starts with the id (docOptions: `<id> <name>_infograph_en.pdf`) or ends the
// `_deck_<id>` / `_brief_<id>` stem; the id must end at a non-id character, so AI3-U7 never claims AI3-U70.
export const useCaseDocFiles = (files, useCaseId) => {
  const id = safeId(useCaseId);
  if (!id) return [];
  const edge = '(?![A-Za-z0-9-])';
  const esc = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const mine = new RegExp(`^${esc}${edge}|_(?:deck|brief)_${esc}${edge}`);
  return filesNewestFirst((Array.isArray(files) ? files : []).filter((f) => f && !f.is_directory && mine.test(String(f.name || ''))));
};

export function overallDocsByFormat(files, useCaseIds) {
  const ids = (Array.isArray(useCaseIds) ? useCaseIds : []).map(safeId).filter(Boolean);
  const own = (name) => (ANY_INFOGRAPH.test(name) && !INFOGRAPH_NAME.test(name)) || ids.some((id) => name.includes(`_deck_${id}`) || name.includes(`_brief_${id}`));
  const all = (Array.isArray(files) ? files : []).filter((f) => f && !f.is_directory && !own(String(f.name || '')));
  const infographs = all.filter((f) => INFOGRAPH_NAME.test(String(f.name || '')));
  const list = all.filter((f) => !infographs.includes(f));
  const known = OVERALL_DOC_FORMATS.flatMap((format) => format.extensions);
  const other = list.filter((f) => !known.includes(fileExtension(f)));
  // Files of an older run (Markdown, CSV, JSON, any other extension) stay reachable in one "Other files" row, shown only when there are some.
  return [...OVERALL_DOC_FORMATS.map((format) => ({ ...format, files: filesNewestFirst(list.filter((f) => format.extensions.includes(fileExtension(f)))) })),
    ...(infographs.length ? [INFOGRAPHIC_FORMAT_ROW(filesNewestFirst(infographs))] : []),
    ...(other.length ? [{ id: 'other', label: 'Other files', extensions: [], files: filesNewestFirst(other) }] : [])];
}
