import sys, re, json, time, datetime as dt
from databricks.sdk import WorkspaceClient
prof, mode, out = sys.argv[1], sys.argv[2], sys.argv[3]   # mode: dry|apply
w = WorkspaceClient(profile=prof)
now = int(time.time()*1000); H24 = now - 24*3600*1000
PROT = re.compile(r'q670|q1124|w669', re.I)
JOBPAT = re.compile(r'walk|inspire-ci|ci_', re.I)
ASSETPAT = re.compile(r'(^|[^a-z0-9])(c98|c1\d\d|walk|ci_|test)', re.I)
rows = []  # kind, id, name, action, reason
def add(*r): rows.append(r)
# runs in last 24h / active
recent, active = set(), set()
for r in w.jobs.list_runs(start_time_from=H24, expand_tasks=False):
    recent.add(r.job_id)
    st = r.state.life_cycle_state.value if r.state and r.state.life_cycle_state else ''
    if st in ('PENDING','RUNNING','TERMINATING','QUEUED','BLOCKED','WAITING_FOR_RETRY'): active.add(r.job_id)
for r in w.jobs.list_runs(active_only=True):
    active.add(r.job_id); recent.add(r.job_id)
jobs = list(w.jobs.list())
TAGIDS=set()
for j in jobs:
    n = (j.settings.name or '') if j.settings else ''
    if not JOBPAT.search(n): continue
    if PROT.search(n): add('job', j.job_id, n, 'SKIP', 'protected name'); continue
    if j.job_id in active: add('job', j.job_id, n, 'SKIP', 'active run'); continue
    if j.job_id in recent: add('job', j.job_id, n, 'SKIP', 'run in 24h'); continue
    if (j.created_time or 0) > H24: add('job', j.job_id, n, 'SKIP', 'created <24h'); continue
    add('job', j.job_id, n, 'DELETE', 'walk/ci job idle >24h')
    tg = (j.settings.tags or {})
    for key in ('dbx_inspire_ai_dashboard_id','dbx_inspire_ai_genie_space_id'):
        for x in str(tg.get(key) or '').replace(';',',').split(','):
            if x.strip(): TAGIDS.add(x.strip())
# genie
try:
    tok = None
    while True:
        r = w.genie.list_spaces(page_size=100, page_token=tok) if tok else w.genie.list_spaces(page_size=100)
        for s in (r.spaces or []):
            t = s.title or ''
            if s.space_id in TAGIDS: add('genie', s.space_id, t, 'CHECKAGE', 'tagged by idle walk job'); continue
            if not ASSETPAT.search(t): add('genie', s.space_id, t, 'SKIP', 'title not test-marked'); continue
            if PROT.search(t): add('genie', s.space_id, t, 'SKIP', 'protected name'); continue
            add('genie', s.space_id, t, 'CHECKAGE', '')
        tok = r.next_page_token
        if not tok: break
except Exception as e: add('genie','-','-','ERROR',str(e)[:200])
# dashboards
try:
    for d in w.lakeview.list():
        t = d.display_name or ''; p = d.path or ''
        ts = d.create_time or d.update_time or ''
        if not (d.dashboard_id in TAGIDS or ASSETPAT.search(t) or ASSETPAT.search(p)): add('dashboard', d.dashboard_id, t, 'SKIP', 'not test-marked'); continue
        if PROT.search(t+p): add('dashboard', d.dashboard_id, t, 'SKIP', 'protected name'); continue
        if d.lifecycle_state and d.lifecycle_state.value=='TRASHED': continue
        try: age_ok = dt.datetime.fromisoformat(ts.replace('Z','+00:00')).timestamp()*1000 < H24
        except Exception: age_ok = False
        add('dashboard', d.dashboard_id, t, 'DELETE' if age_ok else 'SKIP', 'test dashboard >24h' if age_ok else 'age <24h or unknown')
except Exception as e: add('dashboard','-','-','ERROR',str(e)[:200])
# alerts count
try: nal = len(list(w.alerts.list()))
except Exception as e: nal = 'ERR '+str(e)[:80]
# apps
apps = list(w.apps.list())
for a in apps:
    n = a.name
    st = a.compute_status.state.value if a.compute_status and a.compute_status.state else ''
    if not (n.startswith('inspire-c98-') or 'test' in n): continue
    if PROT.search(n): add('app', n, n, 'SKIP', 'protected name'); continue
    if st != 'RUNNING' and st != 'ACTIVE': add('app', n, n, 'SKIP', 'state '+st); continue
    last = a.active_deployment.create_time if a.active_deployment else None
    pend = a.pending_deployment.create_time if a.pending_deployment else None
    lt = max([x for x in (last,pend) if x] or [''])
    try: recentdep = dt.datetime.fromisoformat(lt.replace('Z','+00:00')).timestamp()*1000 >= H24
    except Exception: recentdep = True
    if recentdep: add('app', n, n, 'SKIP', 'deployment <24h or unknown'); continue
    sp = a.service_principal_client_id
    busy = any((r.creator_user_name==sp or getattr(r,"run_as_user_name",None)==sp) for r in w.jobs.list_runs(active_only=True))
    if busy: add('app', n, n, 'SKIP', 'SP job running'); continue
    add('app', n, n, 'STOP', 'active, idle >24h')
counts = dict(apps=len(apps), jobs=len(jobs), genie=sum(1 for r in rows if r[0]=='genie'), dashboards=sum(1 for r in rows if r[0]=='dashboard'), alerts=nal)
json.dump(dict(profile=prof, counts=counts), open(out+'.counts.json','w'))
if mode=='dry' or True:
    pass
# need genie age: fetch via API for CHECKAGE
final=[]
for k,i,n,act,why in rows:
    if act=='CHECKAGE':
        try:
            g = w.api_client.do('GET', f'/api/2.0/genie/spaces/{i}')
            ct = int(g.get('create_time') or g.get('created_timestamp') or 0)
            if ct and ct < 1e11: ct*=1000
            if ct and ct < H24: act, why = 'DELETE', 'test genie >24h'
            else: act, why = 'SKIP', 'age <24h or unknown'
        except Exception as e: act, why = 'SKIP', 'age lookup failed '+str(e)[:60]
    final.append((k,i,n,act,why))
if mode=='apply':
    res=[]
    for k,i,n,act,why in final:
        status=''
        if act in ('DELETE','STOP'):
            try:
                if k=='job': w.jobs.delete(int(i))
                elif k=='genie': w.genie.trash_space(i)
                elif k=='dashboard': w.lakeview.trash(i)
                elif k=='app': w.apps.stop(i)
                status='OK'
            except Exception as e: status='ERR '+str(e)[:100].replace('\t',' ')
        res.append((k,i,n,act,why,status))
    final=res
with open(out,'w') as f:
    for r in final: f.write('\t'.join([prof]+[str(x).replace('\t',' ').replace('\n',' ') for x in r])+'\n')
print(prof, counts, {a:sum(1 for r in final if r[3]==a) for a in ('DELETE','STOP','SKIP','ERROR')})
