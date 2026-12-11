// N02 helper: open the run of `session` from the Get Started list. The list shows only the 5 newest runs, so when no button leads to the session, deep-link #/build/<session> (as cujc_appcore does with #/review/).
export async function openRunOfSession(page, session, app, settle) {
  const btns = page.getByRole('button', { name: /^Open run / });
  const n = await btns.count();
  for (let i = 0; i < n; i++) {
    await btns.nth(i).click(); await settle(page, 3000);
    if (!session || page.url().includes(session)) return { detail: `opened #${i} of ${n}` };
    await page.goBack(); await settle(page, 2000);
  }
  await page.goto(`${app}/#/build/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
  if (!page.url().includes(session)) throw new Error(`no Open run button leads to session ${session} (${n} buttons) and the deep link did not open it`);
  return { detail: `deep-link #/build/${session} (session not among ${n} listed runs)` };
}
