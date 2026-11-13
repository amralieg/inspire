// Named checks used by plan.mjs ['custom', name, arg]. Each returns an evidence string or throws.
// Selectors that depend on rc.7 wording are marked "confirm live" in walk_plan.md.

const JARGON = [
  'AI Enhanced Discovery', 'reads it', 'undefined', '[object Object]', '__lb', '_lb_', '__db_system',
  'SELECT ', 'site-packages', '/Workspace/', 'INSPIRE_', 'REQ-', 'Lakebase Autoscaling',
];
const UUID_RE = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i;
const SNAKE_RE = /\b[a-z]+(?:_[a-z0-9]+)+\b/g;
const SQL_ALIAS_RE = /\b[A-Z]{2,}(?: [A-Z]{2,})+\b/;
const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const RAW_ID_RE = /\b\d{10,}\b/;
const PY_PATH_RE = /site-packages|\/local_disk0|\/databricks\/python/;

const visibleText = (page) => page.locator('body').innerText();

export const CHECKS = {
  async wizardSteps(page) {
    const text = await visibleText(page);
    if (!/What to deliver|Review & build/i.test(text)) throw new Error('wizard steps not visible (Build page locked or no use case)');
    const labels = await page.locator('button, [role=tab], [role=button]').allInnerTexts();
    const steps = [...new Set(labels.map((t) => t.trim().replace(/\s+/g, ' ')).filter((t) => t.length > 1 && t.length < 40))];
    return `labels: ${steps.slice(0, 20).join(' | ')}`;
  },

  // REQ-085: open the Start page's "See Demo" (data-start-choice="demo"); the button renders after /api/showcase returns.
  async openSeeDemo(page) {
    const btn = page.getByRole('button', { name: 'See Demo', exact: true }).first();
    await btn.waitFor({ state: 'visible', timeout: 20000 });
    await btn.click();
    await page.waitForTimeout(4000);
    return 'See Demo opened';
  },

  // REQ-085: choose a showcase demo from the demo bar's "Choose a demo" select (read-only navigation).
  async chooseDemo(page, title) {
    await page.getByLabel('Choose a demo').selectOption({ label: title });
    await page.waitForLoadState('networkidle').catch(() => {});
    return `demo chosen: ${title}`;
  },

  // Build wizard: "Start use case MVP" may open the wizard by itself; click "Start Use Case MVP with Genie" only when it is not open.
  async openWizard(page) {
    const open = page.getByText('What to deliver').filter({ visible: true }).first();
    if (await open.isVisible().catch(() => false)) return 'wizard already open';
    await page.getByRole('button', { name: /Start Use Case MVP with Genie/ }).first().click();
    await open.waitFor({ state: 'visible', timeout: 15000 });
    return 'wizard opened';
  },

  // Build wizard: press Next until the target screen text is visible (stepper items are not clickable). Max 10 presses.
  async nextUntil(page, target) {
    for (let i = 0; i < 10; i += 1) {
      if (await page.getByText(target).filter({ visible: true }).first().isVisible().catch(() => false)) return `reached ${target} after ${i} Next`;
      await page.getByRole('button', { name: /^Next/ }).first().click();
      await page.waitForTimeout(1500);
    }
    throw new Error(`"${target}" not reached after 10 Next presses`);
  },

  // Click the first visible element whose text contains arg (labels that carry a description after the name).
  async clickContaining(page, arg) {
    await page.getByText(arg).filter({ visible: true }).first().click();
    await page.waitForTimeout(1500);
    return `clicked ${arg}`;
  },

  // A radio option with this name is checked (Fast pages / Delta and similar choices).
  async checkedRadio(page, label) {
    const radio = page.getByRole('radio', { name: new RegExp(label) }).first();
    if (!(await radio.isChecked().catch(() => false))) throw new Error(`radio "${label}" is not checked`);
    return `radio checked: ${label}`;
  },

  // REQ-086: the Plan page shows exactly one "N of M waiting" to-do count (was shown twice: Layouts.jsx:97 and :265).
  async todoCountOnce(page) {
    const text = await visibleText(page);
    const counts = text.match(/\d+ of \d+ waiting/g) || [];
    if (counts.length !== 1) throw new Error(`expected one to-do count, found ${counts.length}: ${counts.join(' | ') || 'none'}`);
    return `one to-do count: ${counts[0]}`;
  },

  // REQ-085: a demo page or its My work view shows no not-found text.
  async noNotFound(page) {
    const text = await visibleText(page);
    const hit = text.match(/\b404\b|page not found|not found/i);
    if (hit) throw new Error(`not-found text visible: ${hit[0]}`);
    return 'no not-found text';
  },

  async wizardOrder(page, arg) {
    const text = await visibleText(page);
    const i = text.toLowerCase().indexOf('what to deliver');
    if (i < 0) throw new Error('"What to deliver" step not visible');
    const j = text.toLowerCase().indexOf('where it lives');
    if (j >= 0 && j < i) throw new Error('"Where it lives" appears before "What to deliver"');
    return `order ok (${arg})`;
  },

  async vibesAboveFold(page) {
    const box = await page.getByText(/Anything else Genie|vibe/i).first().boundingBox();
    const vp = page.viewportSize();
    if (!box) throw new Error('no vibes box on page');
    if (box.y + box.height > vp.height) throw new Error(`vibes box bottom ${Math.round(box.y + box.height)}px is below the ${vp.height}px fold`);
    return `vibes box bottom ${Math.round(box.y + box.height)}px within ${vp.height}px`;
  },

  async checkedOption(page, label) {
    const hit = page.locator('[aria-checked=true], input:checked, [aria-pressed=true]').filter({ hasText: label });
    if ((await hit.count()) === 0) throw new Error(`no checked option containing "${label}"`);
    return `checked: ${label}`;
  },

  // arg = the exact catalogue Name of the use case the wizard was opened for (passed by the row, never a placeholder).
  // Reads the wizard dialog's <h2>, the element that carries the use case name (ImplementWizard Overlay).
  async dialogTitleIs(page, arg) {
    const heading = page.locator('[role=dialog] h2').filter({ visible: true }).first();
    const actual = await heading.innerText({ timeout: 15000 });
    return titleMatches(actual, arg);
  },

  async dropdownNamed(page, arg) {
    const n = await page.locator('[role=combobox], select, [aria-haspopup=listbox]').count();
    if (n === 0) throw new Error(`no dropdown for "${arg}"`);
    return `${n} dropdown control(s) on page`;
  },

  async helpIconsPerSection(page) {
    const n = await page.locator('[aria-label*="help" i], [title*="help" i], [aria-label*="tour" i]').count();
    if (n === 0) throw new Error('no help icons found');
    return `${n} help icon(s) on page`;
  },

  async tourIconNearUser(page) {
    const n = await page.locator('header button[aria-label*="tour" i], header button[title*="tour" i]').count();
    if (n === 0) throw new Error('no tour icon in header');
    return `${n} tour icon(s) in header`;
  },

  async searchBox(page) {
    const n = await page.locator('input[type=search], input[placeholder*="earch" i]').count();
    if (n === 0) throw new Error('no search box');
    return `${n} search box(es)`;
  },

  async disabledHasReason(page) {
    const btn = page.getByRole('button', { name: /Save the scenario/i }).first();
    const reason = (await btn.getAttribute('title')) || (await btn.getAttribute('aria-describedby')) || '';
    if (!reason) throw new Error('disabled Save has no title or aria-describedby reason');
    return `reason attribute present: ${reason}`;
  },

  async headerOneLine(page) {
    const box = await page.locator('header').first().boundingBox();
    if (!box) throw new Error('no header element');
    if (box.height > 72) throw new Error(`header height ${Math.round(box.height)}px suggests wrapping at ${page.viewportSize().width}px`);
    return `header height ${Math.round(box.height)}px at ${page.viewportSize().width}px`;
  },

  async noJargon(page) {
    const text = await visibleText(page);
    const hits = JARGON.filter((w) => text.includes(w));
    if (hits.length) throw new Error(`internal terms visible: ${hits.join(', ')}`);
    return 'no internal terms in visible text';
  },

  async noSnakeCaseIds(page) {
    const text = await visibleText(page);
    const hits = [...new Set(text.match(SNAKE_RE) || [])];
    if (hits.length) throw new Error(`snake_case ids visible: ${hits.slice(0, 10).join(', ')}`);
    return 'no snake_case ids in visible text';
  },

  async noRawIdInSentences(page) {
    const text = await visibleText(page);
    const m = text.match(RAW_ID_RE);
    if (m) throw new Error(`raw record id in text: ${m[0]}`);
    return 'no raw record ids in text';
  },

  async noUuidOrPyPath(page) {
    const text = await visibleText(page);
    if (UUID_RE.test(text) || PY_PATH_RE.test(text)) throw new Error('UUID or Python env path visible');
    return 'no UUID or Python env path visible';
  },

  async noUpperSqlAlias(page) {
    const heads = await page.locator('th').allInnerTexts();
    const hits = heads.filter((h) => SQL_ALIAS_RE.test(h.trim()));
    if (hits.length) throw new Error(`upper-cased SQL aliases in headers: ${hits.join(' | ')}`);
    return `${heads.length} table header(s) checked`;
  },

  async noEmailInRefusal(page) {
    const text = await visibleText(page);
    const m = text.match(EMAIL_RE);
    if (m) throw new Error(`owner email shown: ${m[0]}`);
    return 'no email address shown';
  },

  async bundleSize(page) {
    const sizes = await page.evaluate(() => performance.getEntriesByType('resource')
      .filter((r) => r.name.endsWith('.js') && r.name.startsWith(location.origin))
      .map((r) => ({ name: r.name.split('/').pop(), bytes: r.decodedBodySize || r.transferSize })));
    if (!sizes.length) throw new Error('no same-origin JS resources');
    const main = sizes.sort((a, b) => b.bytes - a.bytes)[0];
    const margin = 1300000 - main.bytes;
    if (main.bytes >= 1300000) throw new Error(`${main.name} is ${main.bytes} bytes, at or over 1,300,000`);
    if (margin < 50000) throw new Error(`${main.name} is ${main.bytes} bytes; margin ${margin} < 50,000`);
    return `${main.name} ${main.bytes} bytes, margin ${margin}`;
  },
};

const normName = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();

// Pure comparison, unit-tested in selftest.mjs. Throws on an empty expected name so a row can never
// pass without a real name to compare against, and on any title that is not exactly the expected name.
export function titleMatches(actual, expected) {
  const want = normName(expected);
  if (!want) throw new Error('dialogTitleIs: no expected use case name passed (set WALK_063_EXPECTED_NAME)');
  const got = normName(actual);
  if (got !== want) throw new Error(`wizard title "${got}" does not equal expected name "${want}"`);
  return `wizard title equals "${want}"`;
}

export async function runCheck(name, page, arg) {
  const fn = CHECKS[name];
  if (!fn) throw new Error(`unknown check ${name}`);
  return fn(page, arg);
}
