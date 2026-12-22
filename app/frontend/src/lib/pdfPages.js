// REQ-574 / REQ-620 (docsinfo): the pages of a PDF drawn onto canvases, so the View modal shows the document even where the browser has no built-in PDF viewer
// (an embedded viewer there is a blank white frame). pdf.js is loaded only when a PDF is opened. Fonts and cmaps are not needed for the PDFs this app makes.
export const PDF_VIEW_PAGES = 8;
export const pdfPagesShown = (total, rounds = 0) => Math.min(total, PDF_VIEW_PAGES * (1 + Math.max(0, rounds)));

export async function loadPdf(bytes) {
  const pdfjs = await import('pdfjs-dist/build/pdf.min.mjs');
  if (!pdfjs.GlobalWorkerOptions.workerSrc) pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  return pdfjs.getDocument({ data: bytes, isEvalSupported: false }).promise;
}

/** Draws page `n` (1-based) of `pdf` into `canvas` at `width` css px; returns true once drawn. */
export async function drawPdfPage(pdf, n, canvas, width) {
  const page = await pdf.getPage(n);
  const base = page.getViewport({ scale: 1 });
  const ratio = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  const viewport = page.getViewport({ scale: (width / base.width) * ratio });
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${Math.floor(viewport.height / ratio)}px`;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport, canvas }).promise;
  return true;
}
