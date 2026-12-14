// Build MVP wizard stepping for the live walk (REQ-E2E-01, C77-MVP-WIZARD-STALL). The labels are pinned to the product by a test:
// "Start Use Case MVP with Genie" is the dialog TITLE (a <p>); the last step's button is BUILD_IT_LABEL, and Next turns into "Back to Summary" on a revisit.
// The job uploads only this folder, so the labels are copied here; test/walkmvprefusal.test.mjs pins them to the product constants.
export const BUILD_IT_LABEL = 'All Good, Build it Now', BACK_TO_SUMMARY = 'Back to Summary';
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const BUILD_BUTTON = new RegExp(`^${esc(BUILD_IT_LABEL)}`);
export const NEXT_BUTTON = new RegExp(`^(Next|${esc(BACK_TO_SUMMARY)})`);
// Click Next until the build button shows (at most `max` steps); returns true when it is on screen.
export async function stepToBuild(page, dlg, max = 14) {
  const build = dlg.getByRole('button', { name: BUILD_BUTTON });
  for (let k = 0; k < max && !(await build.count()); k++) {
    const n = dlg.getByRole('button', { name: NEXT_BUTTON });
    if (!(await n.count())) break;
    for (let w = 0; w < 60 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
    await n.first().click(); await page.waitForTimeout(k < 3 ? 2500 : 800);
  }
  return (await build.count()) > 0;
}
// R02 (C70-READREFUSAL-WORDING): the refusal must be worded for the person ("You can't read N source table(s); ask the owner for SELECT"), never as "The App can't read".
export function classifyRefusal(t) {
  const person = /You can.t read \d+ source tables?/.test(t), appSide = /The App can.t read/.test(t);
  return { person, appSide, pass: person && !appSide };
}
