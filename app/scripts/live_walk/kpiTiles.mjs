export const KPI_READY = 'section.kpis .kpi-v, [data-head-kpi] b';

export async function kpiTiles(page) {
  return page.evaluate(() => {
    const tiles = [...document.querySelectorAll('section.kpis .kpi')].map((e) => ({ label: e.querySelector('.kpi-l')?.innerText || '', value: e.querySelector('.kpi-v')?.innerText || '' }));
    const head = document.querySelector('[data-head-kpi]');
    if (head) tiles.push({ label: head.querySelector('span')?.innerText || '', value: head.querySelector('b')?.innerText || '' });
    return tiles;
  });
}
