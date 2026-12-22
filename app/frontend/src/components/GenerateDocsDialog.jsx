import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import ModalDialog from './ModalDialog';
import { ColumnsPage, DocsHeader, DocumentsPage, IncludePage, LayoutPage, LayoutStepPage, ReviewPage, StylePage, TITLES, VibePage } from './GenerateDocsPages.jsx';
import { infographicFor } from '../lib/docgen/infographicApi.js';
import { defaultDocOptions, docPages, infographicPlanned, planFiles } from '../lib/docgen/docOptions.js';
import { buildDocModel } from '../lib/docgen/docModel.js';
import { infographicSvg } from '../lib/docgen/docSvg.js';
import { buildAgentModel } from '../lib/docgen/agentModel.js';
import { DOC_STYLES, resolveTheme } from '../lib/docgen/docStyles.js';
import { useDocsRun } from '../lib/docsRun.jsx';
import { trackingIdOf } from '../lib/useCaseFields.js';

const SUBTITLES = {
  lay_pptx: 'Pick how the slides look.', lay_pdf: 'Pick how the PDF looks.', lay_docx: 'Pick how the Word file looks.', lay_infographic: 'Pick an infographic style.',
  documents: 'Which documents do you want?', layout: 'One file or one per use case, and in which languages.', include: 'Pick what each use case shows.',
  style: 'Pick a look. The picture on the right is your real infographic.', columns: 'Pick the columns of the Excel sheet.', vibe: 'Add your own words and your logo, if you like.', review: 'These files will be made and saved to Documents.',
};
const btn = 'inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm text-text-secondary hover:bg-bg-subtle disabled:opacity-50';
const primary = 'inline-flex items-center gap-1.5 rounded-md bg-linear-to-r from-primary-solid to-primary-solid-hover px-4 py-1.5 text-sm font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-50';

// REQ-503: the Strategy Docs wizard. Pages: documents, layout, include, style, columns (Excel only), review; then the files are made and saved.
export default function GenerateDocsDialog({ useCases, values, businessName, summary, foundations, language, folder, apiPostJson, inspireDatabase, warehouseId, sessionId, levelNames, runTotal, onSaved, onReadOnly, onClose }) {
  const single = useCases.length === 1; // D8: opened for one use case: its documents are implied, so "Documents for" and "how many files" are skipped
  const [options, setOptions] = useState(() => defaultDocOptions(language, useCases.length));
  const [pageId, setPageId] = useState('documents');
  const [problem, setProblem] = useState(''); // REQ-664: a problem raised here shows inside the dialog, never in a banner behind it
  const docsRun = useDocsRun();
  const set = (patch) => setOptions((o) => ({ ...o, ...patch }));

  const pages = docPages(options);
  const withInfographic = infographicPlanned(options); // C28 (REQ-570): the infographic is per use case only
  const at = Math.max(0, pages.indexOf(pageId));
  const planOptions = { ...options, businessName, runTotal };
  const plan = useMemo(() => planFiles(planOptions, useCases), [options, businessName, useCases, runTotal]); // eslint-disable-line react-hooks/exhaustive-deps
  const svg = useMemo(() => {
    if (pageId !== 'style') return '';
    if (withInfographic) return infographicFor(useCases[0], { orientation: options.orientation, scenario: options.infographicStyle || '', theme: resolveTheme(options.style, options.palette, options.customColor, options.theme), logo: options.logo, language });
    const m = buildDocModel({ businessName, useCases, values, options });
    const views = buildAgentModel({ businessName, useCases, values, summary, foundations }).ranked; // the use case views, as generateDocs draws the file
    return infographicSvg(m, resolveTheme(options.style, options.palette, options.customColor, options.theme), views);
  }, [pageId, businessName, useCases, values, summary, foundations, options, withInfographic]);

  // REQ-663: the thumbnail is the top-left of the infographic cut to a 4:3 window about 30 typical words-heights wide, so its words are big enough to read on the card.
  const pageOne = (svg) => svg.replace(/^<svg ([^>]*?)viewBox="0 0 (\d+) \d+" width="\d+" height="\d+"/, (_, a, w) => {
    const sizes = [...svg.matchAll(/font-size="([\d.]+)"/g)].map((m) => Number(m[1])).sort((x, y) => x - y);
    const cw = Math.round(Math.min(w / 2, Math.max(160, 30 * (sizes[Math.floor(sizes.length / 2)] || 13)))); const ch = Math.round(cw * 0.75);
    return `<svg ${a}viewBox="0 0 ${cw} ${ch}" width="${cw}" height="${ch}"`;
  });
  // REQ-526 REQ-663: one thumbnail per style drawn from the same model, theme mode and colour as the preview.
  const thumbs = useMemo(() => {
    if (pageId !== 'style') return {};
    const m = buildDocModel({ businessName, useCases, values, options });
    const views = buildAgentModel({ businessName, useCases, values, summary, foundations }).ranked;
    return Object.fromEntries(DOC_STYLES.map((s) => [s.id, pageOne(infographicSvg(m, resolveTheme(s.id, options.palette, options.customColor, options.theme), views))]));
  }, [pageId, businessName, useCases, values, summary, foundations, options]);

  const names = useCases.map((uc) => String(uc.Name || uc.name || uc.use_case || trackingIdOf(uc)));

  // REQ-525: the files are made by the app-level run (lib/docsRun), so they keep going when this dialog is hidden; its panel shows the progress.
  const generate = () => {
    if (onReadOnly) { onReadOnly(); onClose(); return; }
    if (String(folder || '').includes('//')) { setProblem('The Documents folder path has an empty part (no user name after /Users/). Sign in again and retry.'); return; }
    try { docsRun.start({ plan, options, useCases, values, businessName, summary, foundations, folder, post: apiPostJson, inspireDatabase, warehouseId, sessionId, levelNames, names, pages, onSaved }); } catch (e) { setProblem(e?.message || 'The documents could not be started.'); return; }
    onClose();
  };
  const busy = Boolean(docsRun.run?.running);

  const footer = (
    <>
      <button data-variant="secondary" type="button" onClick={() => (at === 0 ? onClose() : setPageId(pages[at - 1]))} className={btn}>{at === 0 ? 'Cancel' : <><ArrowLeft size={14} aria-hidden /> Back</>}</button>
      {pageId === 'review'
        ? <button data-variant="secondary" type="button" onClick={generate} disabled={!plan.length || busy} title={busy ? 'Documents are being made. Wait for them to finish or stop them first.' : undefined} className={primary}>✦ Generate {plan.length} {plan.length === 1 ? 'file' : 'files'}</button>
        : <button data-variant="secondary" type="button" onClick={() => setPageId(pages[at + 1])} disabled={!options.kinds.length} className={primary}>Next <ArrowRight size={14} aria-hidden /></button>}
    </>
  );

  return (
    <ModalDialog titleId="generate-docs-title" title="Strategy Docs" onClose={onClose} widthClass={pageId === 'style' ? 'max-w-5xl' : 'max-w-3xl'} footer={footer}>
      <DocsHeader names={names} pages={pages} pageId={pageId} />
      <section key={pageId} data-docs-page={pageId} aria-label={TITLES[pageId]} className="tab-panel-enter space-y-3">
        <div><h3 className="text-sm font-bold text-text-primary">{pageId === 'documents' ? SUBTITLES.documents : TITLES[pageId]}</h3>{pageId !== 'documents' && <p className="text-xs text-text-secondary">{SUBTITLES[pageId]}</p>}</div>
        {pageId === 'documents' && <DocumentsPage options={options} set={set} single={single} />}
        {pageId.startsWith('lay_') && <LayoutStepPage kind={pageId.slice(4)} options={options} set={set} />}
        {pageId === 'layout' && <LayoutPage options={options} set={set} count={useCases.length} single={single} eachApplies={options.kinds.some((k) => k === 'pptx' || k === 'pdf' || k === 'docx')} />}
        {pageId === 'include' && <IncludePage options={options} set={set} />}
        {pageId === 'style' && <StylePage options={options} set={set} svg={svg} thumbs={thumbs} />}
        {pageId === 'vibe' && <VibePage options={options} set={set} />}
        {pageId === 'columns' && <ColumnsPage options={options} set={set} />}
        {pageId === 'review' && <ReviewPage plan={plan} count={useCases.length} options={options} />}
      </section>
      {problem && <p role="alert" data-docs-problem="" className="text-xs text-error-fg">{problem}</p>}
    </ModalDialog>
  );
}
