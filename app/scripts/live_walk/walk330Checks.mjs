// REQ-330: the served page must load the built asset (the hash the brief names); no --hash given is a failure, never a pass.
export function checkHash(html, want) {
  const served = [...new Set(String(html || '').match(/index-[\w-]+\.js/g) || [])];
  if (!want) return { served, failures: ['no --hash given: the served asset cannot be compared with the build'] };
  return { served, failures: served.includes(want) ? [] : [`served ${served.join(',') || '(none)'} want ${want}`] };
}

// REQ-330 (REQ-506): Genie is the Genie mode of the Screen | Genie switch; the "Ask Genie about ..." buttons are per-item popovers, not the panel.
export async function openGeniePanel(page, settle) {
  const panel = page.locator('aside[aria-label="Ask Genie"]');
  if (!(await panel.count())) await page.locator('[data-mode-switch] [data-mode="genie"]').click();
  await panel.first().waitFor({ timeout: 30000 });
  if (settle) await settle(page, 1500);
}

// REQ-330: a rendered table's innerText joins cells with tabs; only text outside the tables can hold a tab-separated dump.
export function proseText(text, tableTexts = []) {
  return tableTexts.reduce((t, tt) => (tt ? t.split(tt).join('') : t), String(text || ''));
}

// REQ-330: the answer streams (rows arrive one by one); it is final only when two reads in a row show the same table.
export function answerStable(prev, cur) {
  if (!prev || !cur || cur.tables < 1) return false;
  return JSON.stringify([prev.headers, prev.rowCells, prev.text]) === JSON.stringify([cur.headers, cur.rowCells, cur.text]);
}

// REQ-330: every script the page loaded (DOM tags plus network), so "served" is never empty because the tag was injected late.
export async function servedAssets(page, seen = []) {
  const dom = await page.evaluate(() => [...document.scripts].map((s) => s.getAttribute('src') || '').filter(Boolean)).catch(() => []);
  return [...new Set([...dom, ...seen].map((u) => (String(u).match(/index-[\w-]+\.js/) || [])[0]).filter(Boolean))];
}

// Pure check over what the page shows (a node test can drive it): the answer region's text, header texts, row cell counts, table count.
export function checkAnswer({ text, headers, rowCells, tables }) {
  const failures = [];
  if (tables !== 1) failures.push(`expected one answer table, found ${tables}`);
  if (!headers.length) failures.push('answer table has no headers');
  if (rowCells.some((n) => n !== headers.length)) failures.push(`a row has ${rowCells.join('/')} cells for ${headers.length} headers`);
  if (/Asked Genie:/.test(text)) failures.push('answer text starts with internal wording "Asked Genie:"');
  if (/\t/.test(text)) failures.push('answer holds a tab-separated dump');
  return failures;
}

// REQ-330: read the answer from the DOM. tableTexts must be returned: proseText strips them, else the table's own tabs read as a dump.
export function extractAnswer(doc = document) {
  const log = doc.querySelector('[role=log][aria-label="Genie conversation"]');
  const msgs = log ? [...log.querySelectorAll('.msg, [class*=msg]')] : [];
  const last = (msgs.length ? msgs[msgs.length - 1] : log) || doc.body;
  const tables = [...(log || doc).querySelectorAll('table')];
  const t = tables[tables.length - 1];
  return {
    text: (log || doc.body).innerText,
    tableTexts: tables.map((x) => x.innerText),
    tables: tables.length,
    headers: t ? [...t.querySelectorAll('thead th')].map((h) => h.innerText.trim()) : [],
    rowCells: t ? [...t.querySelectorAll('tbody tr')].map((r) => r.children.length) : [],
    last: last.innerText.slice(0, 300),
  };
}
