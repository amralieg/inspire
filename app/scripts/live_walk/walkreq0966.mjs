// REQ-0966: after lifecycle.mjs install, _grant_data_catalogs grants every needed catalog once, no grant hangs, and a Discover on those catalogs starts.
// Usage: --install-log <installer output file of the lifecycle install> --catalogs c1,c2 --own <the App's own catalog> --session <Discover run id>.
import { main } from './rowwalk.mjs';
import { probe, csv, readInstallLog, grantLogProblems } from './walknw.mjs';
export const spec = {
  id: 'REQ-0966', title: 'Install grants every needed data catalog once, no hung grant, Discover starts', needs: ['install-log', 'catalogs', 'own', 'session'],
  route: () => '/',
  async steps(page, a) { a.facts = { log: readInstallLog(a['install-log']), run: (await probe(page, 'GET', `/api/run/${a.session}`)).json || {} }; },
  async expect(_p, a) {
    const f = a.facts || {}; const out = grantLogProblems(f.log || '', csv(a.catalogs), a.own);
    const st = String((f.run || {}).life_cycle_state || '');
    if (!['PENDING', 'QUEUED', 'RUNNING', 'TERMINATED'].includes(st)) out.push(`Discover run did not start: state "${st || 'none'}"`);
    if (/hung|timed out/i.test(f.log || '')) out.push('install log shows a hung grant');
    return out;
  },
};
main(spec, import.meta.url);
