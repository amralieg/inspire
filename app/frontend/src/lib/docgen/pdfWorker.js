// W86 (REQ-806): the vector PDF's pages are drawn and written here, in a worker, while the main thread lays out the next page (pdfLayout.js needs the
// DOM; this does not). Messages out: { ready } once loaded, then { bytes } (transferred) or { error }; in: { page } in page order, then { done: true }.
// A page's ops are pdfLayout's: a chart ('image' with its svg) becomes its shapes and text (svgOps.svgToOps); 'ops' is a chart the main thread
// already drew because it holds a bitmap (only the main thread can rasterize). pageWriter() is also used in the thread when there is no worker.
import { svgToOps } from './svgOps.js';
import { vectorPdfWriter } from './pdfDoc.js';

export function pageWriter() {
  const pdf = vectorPdfWriter();
  let queue = Promise.resolve();
  const opsOf = (op) => (op.t === 'image' ? svgToOps(op.svg, op).ops : op.t === 'ops' ? op.ops : [op]);
  return {
    add: (page) => { queue = queue.then(() => pdf.page({ ...page, ops: page.ops.flatMap(opsOf) })); },
    done: (title) => queue.then(() => pdf.done(title)),
  };
}

if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) {
  const writer = pageWriter();
  globalThis.onmessage = ({ data }) => {
    if (data.page) { writer.add(data.page); return; }
    writer.done(data.title).then(({ bytes }) => globalThis.postMessage({ bytes }, [bytes.buffer]), (e) => globalThis.postMessage({ error: String(e?.message || e) }));
  };
  globalThis.postMessage({ ready: true });
}
