import sys,json,re,subprocess,base64,urllib.parse,datetime
P="my-uae"
def sh(*a):
    r=subprocess.run(["databricks",*a,"-p",P,"-o","json"],capture_output=True,text=True)
    return json.loads(r.stdout) if r.stdout.strip() else None
def hms(ms): return datetime.datetime.fromtimestamp(ms/1000,datetime.UTC)
def log_of(task_run):
    d=sh("jobs","export-run",str(task_run),"--views-to-export","ALL")
    c=d["views"][0]["content"]
    m=re.search(r"__DATABRICKS_NOTEBOOK_MODEL = '([^']+)'",c)
    j=json.loads(urllib.parse.unquote(base64.b64decode(m.group(1)).decode()))
    return ''.join(x['data'] for cmd in j['commands'] for x in (cmd.get('results') or {}).get('data',[]) if isinstance(x,dict) and x.get('type')=='ansi')
def analyse(run_id):
    r=sh("jobs","get-run",str(run_id))
    t=r["tasks"][0]; bp=t["notebook_task"]["base_parameters"]
    op=bp.get("15_operation"); 
    tabs=len(json.loads(bp.get("20_readable_tables","[]"))) if bp.get("20_readable_tables") else len(bp.get("01_uc_metadata","").split(","))
    start=hms(r["start_time"]); out=dict(run=run_id,op=op,tables=tabs,start=start.strftime("%H:%M:%S"),state=r["state"].get("result_state") or r["state"]["life_cycle_state"],name=r["run_name"][:40])
    try: log=log_of(t["run_id"])
    except Exception as e: out["err"]=str(e)[:80]; return out
    def at(pat):
        m=re.search(r"^(\d\d):(\d\d):(\d\d) - .*"+pat,log,re.M)
        if not m: return None
        h,mi,s=map(int,m.groups()[:3]); return h*3600+mi*60+s
    s0=start.hour*3600+start.minute*60+start.second
    out["ver"]=(re.search(r"AGENT_VERSION FIRED\] (\S+)",log) or [0,None])[1]
    out["first_parsed"]=at(r"Parsed \d+ use cases")
    out["first_tracking"]=at(r"Tracking table: session \d+ replaced")
    out["aliases_err"]=len(re.findall("COLUMN_ALIASES_NOT_ALLOWED",log))
    out["temperature"]=len(re.findall("does not support the temperature",log)); out["g32_probe"]=len(re.findall("TEMPERATURE_REJECTED_ADAPTED FIRED",log)); out["stream_warn"]=len(re.findall("Streaming the use case reply did not complete",log))
    out["merge_err"]=len(re.findall(r"MERGE.*(?:fail|error)|could not be written",log,re.I))
    out["cand_fail"]=len(re.findall("Candidate table .* could not be written",log))
    for k in("first_parsed","first_tracking"):
        out[k+"_ttfuc_s"]=(out[k]-s0) if out[k] is not None else None
    return out
if __name__=="__main__":
    for rid in sys.argv[1:]: print(json.dumps(analyse(rid)),flush=True)
