// REQ-800 review walk helpers (no Playwright import, so the dry-run test can load them).
// The use case title of each "Calculate value" button that sits in exactly one use case row (REQ-800 walk800g). The banner link "Calculate value" above the list shares an ancestor with
// the select-all box and every row, so it has no single row and is skipped; walking up stops at the first ancestor that holds row boxes.
export const calcRowTitles = (page) => page.getByRole('button', { name: /Calculate value/ }).evaluateAll((bs) => bs.map((b) => {
  for (let e = b.parentElement; e; e = e.parentElement) {
    const all = [...e.querySelectorAll('input[type=checkbox][aria-label^="Select "]')];
    const boxes = all.filter((x) => x.getAttribute('aria-label') !== 'Select all');
    if (all.length) return boxes.length === 1 && all.length === 1 ? boxes[0].getAttribute('aria-label').replace(/^Select /, '') : null;
  }
  return null;
}).filter(Boolean));
// REQ-800: a review screen answers within this many ms; the bar never moves.
export const REVIEW_BAR_MS = 3000;
