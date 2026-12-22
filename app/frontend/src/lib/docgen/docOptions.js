// FX-113 (REQ-503): wizard options and the file plan (wireframe frames 2a and 2c).
import { nameOfUseCase, trackingIdOf } from '../useCaseFields.js';
import { DOCUMENT_LANGUAGE_CHOICES } from '../../constants/documentLanguages.js';

export const DOC_KINDS = ['infographic', 'pptx', 'pdf', 'xlsx', 'docx'];
// C24 (RC7-B-11): Word is offered and starts unticked, so the files a run makes by default stay the four it made before.
const DEFAULT_KINDS = DOC_KINDS.filter((k) => k !== 'docx' && k !== 'infographic');

// C28 (REQ-570): the overall (all use cases together) documents are Excel, PDF and PowerPoint; the infographic is per use case only.
export const OVERALL_KINDS = ['xlsx', 'pdf', 'pptx'];
// C72-SELECTALL-NO-INFOGRAPHIC (REQ-620): a selection also offers the infographic, made one per selected use case. It is opt-in (options.selectionInfographic,
// set by the wizard when the card is ticked), so the overall kinds above stay Excel, PDF and PowerPoint and kindsOnLayout still drops it on "overall".
export const kindsOffered = (layout) => (layout === 'each' ? [...DOC_KINDS] : ['infographic', ...OVERALL_KINDS]);
export const infographicPlanned = (options) => (options.kinds || []).includes('infographic') && (options.layout === 'each' || options.selectionInfographic === true);
export const kindsForLayout = (layout) => (layout === 'each' ? [...DOC_KINDS] : [...OVERALL_KINDS]);
// C29 (REQ-570): switching to "each use case" ticks the infographic, as the layout copy says; switching to overall drops it.
export const kindsOnLayout = (kinds, layout) => [...kinds.filter((k) => kindsForLayout(layout).includes(k)), ...(layout === 'each' && !kinds.includes('infographic') ? ['infographic'] : [])];
export const ORIENTATIONS = [{ id: 'landscape', label: 'Landscape' }, { id: 'portrait', label: 'Portrait' }];

// C28 (REQ-572): "Vibe your docs": a few clickable examples, and the logo's limits.
export const VIBE_EXAMPLES = [
  'Board-level tone, lead with value, keep each page to one idea.',
  'Plain words for a team that is new to data and AI; no jargon.',
  'Warm and confident, short sentences, always say what to do next.',
  'Sober and precise for a risk committee: state the assumptions behind each number.',
];
export const LOGO_TYPES = ['image/png', 'image/svg+xml', 'image/jpeg'];
export const LOGO_MAX_BYTES = 512 * 1024;
// The type of a picked file: the browser's own, or (when it gives none) the one its extension names.
const EXT_TYPES = { png: 'image/png', svg: 'image/svg+xml', jpg: 'image/jpeg', jpeg: 'image/jpeg' };
export const logoTypeOf = ({ name = '', type = '' }) => type || EXT_TYPES[String(name).split('.').pop().toLowerCase()] || '';
export const checkLogo = ({ type, size }) => {
  if (!LOGO_TYPES.includes(type)) return 'Use a PNG, SVG or JPEG picture.';
  if (!(size > 0) || size > LOGO_MAX_BYTES) return `The logo must be under ${LOGO_MAX_BYTES / 1024} KB.`;
  return '';
};

export const CONTENT_BLOCKS = [
  { id: 'use_case_story', label: 'Use case story', hint: 'What the use case does, in plain words' },
  { id: 'value_story', label: 'Value story', hint: 'Why the money figure makes sense' },
  { id: 'value_projection', label: 'Value projection', hint: 'Three-year low, likely and high' },
  { id: 'value_formula', label: 'Value formula', hint: 'The factors behind the figure' },
  { id: 'inspire_score', label: 'go/inspire score', hint: 'The 0 to 10 score' },
  { id: 'strategy_link', label: 'Strategy link', hint: 'How it ties to the business strategy' },
  { id: 'genie_questions', label: 'Genie questions', hint: 'Questions to ask the data' },
  { id: 'build_status', label: 'Build status', hint: 'Where the build stands' },
  { id: 'next_steps', label: 'Next steps', hint: 'What to do next' },
  { id: 'disclaimer', label: 'Disclaimer', hint: 'Estimates are AI-generated' },
];

// C24 (REQ-503): each column belongs to exactly one group; the Excel step shows a group tick over its column ticks.
const COLUMN_GROUPS = [
  { id: 'identity', label: 'Identity', columns: [['id', 'ID'], ['name', 'Use case'], ['domain', 'Domain'], ['subdomain', 'Subdomain'], ['type', 'Type'], ['open', 'Open']] },
  { id: 'business', label: 'Business', columns: [['statement', 'Statement'], ['use_case_story', 'Use case story'], ['business_value', 'Business value'], ['sponsor', 'Sponsor'],
    ['beneficiary', 'Beneficiary'], ['priority_alignment', 'Priority alignment'], ['strategic_alignment', 'Strategic alignment'], ['strategy_levels', 'Strategy levels']] },
  { id: 'value', label: 'Value', columns: [['inspire_score', 'Score'], ['quality', 'Quality'], ['priority', 'Priority'], ['best_of_best_reason', 'Best of Best / below bar reason'], ['value', 'Value (USD)'], ['value_status', 'Value status'], ['value_story', 'Value story'],
    ['y1', 'Year 1'], ['y2', 'Year 2'], ['y3', 'Year 3'], ['financial', 'Financial benefits'], ['non_financial', 'Non-financial benefits']] },
  { id: 'data', label: 'Data', columns: [['tables_count', 'Tables (count)'], ['tables', 'Tables'], ['technique', 'Technique'], ['foundations', 'Foundations']] },
  { id: 'delivery', label: 'Delivery', columns: [['kpis', 'KPIs'], ['key_results', 'Expected key results'], ['measures', 'Measures of success']] },
];
// The flat list in the sheet order (REQ-622: every field, in the order of the wireframe); each column names its group.
const LEGACY_ORDER = ['id', 'name', 'domain', 'subdomain', 'inspire_score', 'quality', 'priority', 'best_of_best_reason', 'value', 'value_status', 'y1', 'y2', 'y3', 'type', 'technique', 'sponsor',
  'beneficiary', 'tables_count', 'tables', 'statement', 'use_case_story', 'value_story', 'business_value', 'kpis', 'key_results', 'measures', 'financial', 'non_financial', 'foundations',
  'priority_alignment', 'strategic_alignment', 'strategy_levels', 'open'];
const BY_ID = Object.fromEntries(COLUMN_GROUPS.flatMap((g) => g.columns.map(([id, label]) => [id, { id, label, group: g.id }])));
export const EXCEL_COLUMNS = LEGACY_ORDER.map((id) => BY_ID[id]);
// REQ-656: the default and one-click Excel columns, 17 of them, in sheet order; the strategy level and filter columns come on top, so the sheet stays within 20.
export const DEFAULT_EXCEL_COLUMNS = ['id', 'name', 'domain', 'subdomain', 'inspire_score', 'priority', 'value', 'y1', 'y2', 'y3', 'type', 'sponsor', 'tables', 'statement', 'business_value', 'kpis', 'best_of_best_reason'];
export const EXCEL_GROUPS = COLUMN_GROUPS.map((g) => ({ id: g.id, label: g.label, columns: EXCEL_COLUMNS.filter((c) => c.group === g.id).map((c) => c.id) }));
// The ticked columns in the sheet order (an unknown id is dropped).
export const EXCEL_AUTO_COLUMNS = 'After these, the Use cases sheet adds one Strategy level column per level and one Filter column per data filter, when the use cases have them.'; // REQ-462
export const orderedColumns = (ids) => EXCEL_COLUMNS.map((c) => c.id).filter((id) => (ids || []).includes(id));

// REQ-593 (D9, D10): a document type with its own layout step, and the layout that suits it best (preselected, badged Recommended).
export const LAYOUT_CHOICES = [{ id: 'infographic', label: 'Infographic layout', hint: 'Big numbers, icons and pictures; little text' }, { id: 'standard', label: 'Standard pages', hint: 'Headings and text, page by page' }];
const RECOMMENDED_LAYOUT = { pptx: 'infographic', pdf: 'infographic', infographic: 'infographic', docx: 'standard' };
export const recommendedLayout = (kind) => RECOMMENDED_LAYOUT[kind] || 'standard';
export const layoutOf = (options, kind) => options.layouts?.[kind] || recommendedLayout(kind);
// The wizard's steps. D9: every run has one layout step per selected document type after the documents step; Excel has its columns step.
export function docPages(options) {
  const lay = DOC_KINDS.filter((k) => k !== 'xlsx' && options.kinds.includes(k)).map((k) => `lay_${k}`);
  const blocks = options.kinds.some((k) => k === 'pptx' || k === 'pdf' || k === 'docx'); // REQ-662: the content blocks only shape PDF, PowerPoint and Word, so an infographic or Excel pick skips that page
  return ['documents', ...lay, 'layout', ...(blocks ? ['include'] : []), 'style', ...(options.kinds.includes('xlsx') ? ['columns'] : []), 'vibe', 'review'];
}

export function defaultDocOptions(language = 'English', count = 2) {
  return {
    kinds: [...DEFAULT_KINDS],
    selectionInfographic: false, // REQ-620: an infographic per use case for an overall selection; the wizard sets it when that card is ticked
    layout: count === 1 ? 'each' : 'one', // D8: one use case means one file per type
    includeInfographic: true, // D14: the PDF ends with the infographic page unless the person turns it off
    layouts: {}, // D9: the layout picked per document type; none picked means the recommended one
    languages: [language],
    blocks: ['use_case_story', 'value_story', 'value_projection', 'inspire_score', 'disclaimer'],
    columns: [...DEFAULT_EXCEL_COLUMNS], // REQ-656: 17 useful columns; the wizard can tick any other
    style: 'original', // REQ-526: the four designs come first; the original is the default
    palette: 'databricks',
    customColor: '',
    theme: 'light', // REQ-525: 'light' or 'dark' (PDF and PowerPoint; Excel stays light)
    orientation: 'landscape', // C28 (REQ-570): the per use case infographic, 'landscape' or 'portrait'
    infographicStyle: '', // C29: '' lets the AI choose per use case; an id from infographicApi INFOGRAPHIC_STYLES forces that concept
    vibe: '', // C28 (REQ-572): the person's words that guide the documents' wording
    logo: null, // C28 (REQ-572): { name, type, size, dataUrl }
  };
}

// D11: the file name part from a use case id and name: characters invalid in file names removed.
const fileSafe = (s) => String(s ?? '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '').replace(/\s+/g, ' ').trim();
const LANG_CODES = Object.fromEntries(['en', 'fr', 'de', 'es', 'hi', 'zh', 'ja', 'ar', 'pt', 'ru', 'sv', 'da', 'nb', 'fi', 'it', 'pl', 'ro', 'uk', 'nl', 'ko', 'id', 'ms', 'ta', 'he'].map((c, i) => [DOCUMENT_LANGUAGE_CHOICES[i], c]));
const safe = (s) => String(s ?? '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);

// Infographic: one PDF per use case (C28), none for the overall run. PowerPoint and the PDF brief follow the layout. Excel: one. Repeated per language.
export function planFiles(options, useCases = []) {
  const ids = (useCases || []).map((u, i) => trackingIdOf(u) || String(i + 1));
  const kinds = (options.kinds || []).filter((k) => k !== 'infographic' || infographicPlanned(options)); // C28: no overall infographic unless the selection asked for one (REQ-620)
  const biz = safe(options.businessName) || 'go/inspire';
  const multi = (options.languages || []).length > 1;
  const partial = options.runTotal > ids.length ? `_${ids.length}_selected` : ''; // C38-C03br3-05: a file of some of the run's use cases never takes the run-level file's name
  const out = [];
  const seen = new Set();
  const push = (kind, ext, stem, useCaseIds, language, extra = {}, i = -1) => {
    const lang = multi ? `_${safe(language)}` : '';
    // D11: a per use case file is named by its use case ("AI3-U7 Calculate Price Elasticity_en.pptx"; the PDF and the infographic add _catalog or _infograph); the overall files keep the run name.
    const base = i < 0 ? `${biz}_${stem}${partial}${lang}` : `${fileSafe(ids[i])} ${fileSafe(nameOfUseCase(useCases[i]))}${kind === 'pdf' || kind === 'infographic' ? `_${stem}` : ''}_${LANG_CODES[language] || 'en'}`;
    let name = `${base}.${ext}`;
    for (let n = 2; seen.has(name); n += 1) name = `${base}_${n}.${ext}`;
    seen.add(name);
    out.push({ kind, ext, name, useCaseIds, language, ...extra });
  };
  const pdfExtra = { includeInfographic: options.includeInfographic !== false };
  for (const language of options.languages || []) {
    for (const kind of kinds) {
      if (kind === 'infographic') ids.forEach((id, i) => push(kind, 'pdf', 'infograph', [id], language, { orientation: options.orientation === 'portrait' ? 'portrait' : 'landscape' }, i));
      else if (kind === 'xlsx') push(kind, 'xlsx', 'use_cases', ids, language);
      else if (kind === 'pptx' || kind === 'pdf' || kind === 'docx') {
        const stem = { pptx: 'deck', pdf: 'catalog' }[kind] || 'brief'; // c25_export: the PDF is the catalog, the infographic is the infograph
        if (options.layout === 'each') ids.forEach((id, i) => push(kind, kind, stem, [id], language, kind === 'pdf' ? pdfExtra : {}, i));
        else push(kind, kind, stem, ids, language, kind === 'pdf' ? pdfExtra : {});
      }
    }
  }
  return out;
}
