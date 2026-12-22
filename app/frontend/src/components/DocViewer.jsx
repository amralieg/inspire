import { useEffect, useRef, useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import FilePreview from './FilePreview';
import ModalDialog from './ModalDialog';
import { responseError } from '../lib/apiClient';
import { viewOf } from '../lib/docView';
import { drawPdfPage, loadPdf, pdfPagesShown } from '../lib/pdfPages';

const btn = 'inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm text-text-secondary hover:bg-bg-subtle disabled:opacity-50';

// REQ-574/620 (docsinfo): the PDF's pages are drawn on canvases (data-pdf-page), because an embedded PDF viewer is a blank white frame in a browser without
// one. The browser's own viewer stays one click away in the same modal (the iframe below the pages).
function PdfPages({ url }) {
  const box = useRef(null);
  const [state, setState] = useState({ pages: 0, total: 0, failed: false });
  const [rounds, setRounds] = useState(0);
  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const resp = await fetch(url);
        if (!resp.ok) await responseError(resp.clone());
        const bytes = new Uint8Array(await resp.arrayBuffer());
        const pdf = await loadPdf(bytes);
        const shown = pdfPagesShown(pdf.numPages, rounds);
        if (dead) return;
        setState({ pages: shown, total: pdf.numPages, failed: false });
        await new Promise((r) => { requestAnimationFrame(() => r()); });
        const width = Math.max(320, Math.min(820, (box.current?.clientWidth || 820) - 2));
        for (let n = 1; n <= shown && !dead; n += 1) {
          const canvas = box.current?.querySelector(`[data-pdf-page="${n}"]`);
          if (canvas) await drawPdfPage(pdf, n, canvas, width);
        }
      } catch { if (!dead) setState({ pages: 0, total: 0, failed: true }); }
    })();
    return () => { dead = true; };
  }, [url, rounds]);
  if (state.failed) return null;
  return (
    <div ref={box} data-pdf-pages="" className="space-y-3">
      {Array.from({ length: state.pages }, (_, i) => <canvas key={i} data-pdf-page={i + 1} role="img" aria-label={`Page ${i + 1} of ${state.total}`} className="mx-auto block max-w-full rounded-md border border-border bg-white" />)}
      {state.total > state.pages && <p className="text-xs text-text-secondary">Showing the first {state.pages} of {state.total} pages. <button type="button" data-pdf-more="" className="underline" onClick={() => setRounds((n) => n + 1)}>Show more pages</button> or download the file for the rest.</p>}
    </div>
  );
}

// C25 (REQ-559): "View" for a document: opens in place over the page, nothing navigates. `load()` returns the file's Blob (or null when it could not be read;
// the page then says why). A PDF is an iframe from a blob URL, a deck is its slides (picture when the slide has one, else its text), a sheet is a table.
export default function DocViewer({ name, load, onDownload, onClose }) {
  const [view, setView] = useState(null);
  useEffect(() => {
    let cancelled = false;
    let made = null;
    (async () => {
      const blob = await load();
      if (cancelled) return;
      if (!blob) { onClose(); return; }
      made = await viewOf(name, blob);
      if (!cancelled) setView(made);
    })();
    return () => {
      cancelled = true;
      if (made?.url) URL.revokeObjectURL(made.url);
      made?.slides?.forEach((s) => { if (s.image) URL.revokeObjectURL(s.image); });
    };
  }, [name]); // eslint-disable-line react-hooks/exhaustive-deps

  const preview = view && ['pdf', 'csv', 'error'].includes(view.type) ? <FilePreview name={name} loading={false} data={view} pdfClassName={view.type === 'pdf' ? 'mt-2 h-[70vh] rounded-lg' : 'h-[70vh] rounded-lg'} /> : null;
  return (
    <ModalDialog titleId="doc-viewer-title" title={name} onClose={onClose} widthClass="max-w-4xl" dialogAttrs={view ? { 'data-doc-viewer': name } : undefined}
      footer={<><button data-variant="secondary" type="button" onClick={onClose} className={btn}>Close</button>
        <button data-variant="secondary" type="button" onClick={onDownload} className={btn} aria-label={`Download ${name} from the viewer`}><Download size={14} aria-hidden /> Download</button></>}>
      {!view && <div className="flex items-center justify-center gap-2 py-6 text-caption text-text-secondary"><Loader2 size={14} className="animate-spin" aria-hidden /> Opening {name}...</div>}
      {view?.type === 'slides' && (
        <ol aria-label={`Slides of ${name}`} className="space-y-3">
          {view.slides.map((s, i) => (
            <li key={i} data-slide={i + 1} className="rounded-lg border border-border p-3">
              <p className="text-xs text-text-tertiary">Slide {i + 1}</p>
              <p className="text-sm font-bold text-text-primary" dir="auto">{s.title}</p>
              {s.image ? <img src={s.image} alt={`Slide ${i + 1}: ${s.title}`} className="mt-2 w-full rounded-md border border-border" />
                : s.lines.length > 0 && <ul className="mt-1 list-disc ps-5 text-xs text-text-secondary" dir="auto">{s.lines.map((l, j) => <li key={j}>{l}</li>)}</ul>}
            </li>
          ))}
        </ol>
      )}
      {view?.type === 'text' && (
        <div role="document" aria-label={`Text of ${name}`} className="space-y-2 text-sm text-text-primary" dir="auto">{view.paragraphs.map((p, i) => <p key={i}>{p}</p>)}</div>
      )}
      {view?.type === 'pdf' && <PdfPages url={view.url} />}
      {view?.type === 'pdf' && <details data-pdf-native="" className="mt-3 text-xs text-text-secondary"><summary className="cursor-pointer">Open in the browser's PDF viewer</summary>{preview}</details>}
      {view && ['csv', 'error'].includes(view.type) && preview}
    </ModalDialog>
  );
}
