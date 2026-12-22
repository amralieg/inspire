export async function openFolded(page, what) {
  const change = page.getByRole('button', { name: `Change ${what}`, exact: true });
  await change.waitFor({ state: 'visible', timeout: 5000 }).catch(() => null);
  if (await change.count()) await change.click();
}
