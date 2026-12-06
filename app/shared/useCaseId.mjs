// REQ-569 + REQ-811: the one place that knows the use case id forms. New runs write AIxxxUCyyy (run number, use case number; AI001UC025);
// the AIx-UCx form (hyphen) of earlier builds still parses; sessions saved before wrote Nx-Ux and
// their tables are never rewritten, so every printer shows the new form (displayId) and every lookup accepts both (storedForms,
// sameUseCaseId, pickStoredId). Shared by the Inspire frontend and the backend (the backend requires it, esbuild bundles it).
// The Python agent keeps the same three rules in inspire_use_case_id / inspire_display_use_case_id / inspire_parse_use_case_id.
const OLD_FORM = /^N(\d+)-U(\d+)$/;
const NEW_FORM = /^AI(\d+)-?UC(\d+)$/;
const OLD_IN_TEXT = /\bN(\d+)-U(\d+)\b/g;

const text = (value) => String(value ?? '').trim();

// Build the id of use case `index` in run `run`; the zero padding is three digits and numbers past 999 keep growing.
export function buildUseCaseId(run, index, width = 3) {
  const pad = (n) => String(n).padStart(width, '0');
  return `AI${pad(run)}UC${pad(index)}`;
}

// { domain, index } for either form; null for anything else.
export function parseUseCaseId(value) {
  const id = text(value);
  const m = OLD_FORM.exec(id) || NEW_FORM.exec(id);
  return m ? { domain: Number(m[1]), index: Number(m[2]) } : null;
}

// What a person reads: N01-U02 prints AI01-UC02 (padding kept); the new form and any other text pass through.
export function displayId(value) {
  const id = text(value);
  const m = OLD_FORM.exec(id);
  return m ? `AI${m[1]}-UC${m[2]}` : id;
}

// REQ-810: the use case part of an id, for a chart label: AI001UC025 and AI01-UC02 give UC025 / UC02, N01-U02 and P01-U01 give U02 / U01.
export function ucPartOf(value) {
  const id = text(value);
  return (/UC\d+$/.exec(id) || /U\d+$/.exec(id) || [id])[0];
}

// Every old id inside a sentence, rewritten.
export function displayText(value) {
  return String(value ?? '').replace(OLD_IN_TEXT, (_, d, u) => `AI${d}-UC${u}`);
}

function oldForm(value) {
  const m = /^AI(\d+)-UC(\d+)$/.exec(text(value));
  return m ? `N${m[1]}-U${m[2]}` : '';
}

// The forms a saved row may hold the id in: the asked form first, then the other one.
export function storedForms(value) {
  const id = text(value);
  const other = OLD_FORM.test(id) ? displayId(id) : oldForm(id);
  return other ? [id, other] : [id];
}

export function sameUseCaseId(a, b) {
  const x = text(a);
  const y = text(b);
  return x === y || displayId(x) === displayId(y);
}

// The id a table holds for the asked one (either form), or null when none matches.
export function pickStoredId(asked, stored) {
  const list = Array.isArray(stored) ? stored.map(text) : [];
  return list.find((id) => id === text(asked)) || list.find((id) => sameUseCaseId(id, asked)) || null;
}
