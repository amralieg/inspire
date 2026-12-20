# Databricks serverless entry point for one walk task.
# Args: SCRIPT_DIR SCRIPT OUT APP_URL [script args...]
# Reads the walk SP (secret scope inspire_walk, keys client_id/client_secret) with dbutils inside the job, mints an
# OAuth client-credentials token and hands it to the walk only through the environment. Values are never printed:
# the log is scrubbed of the token, client id and secret before it is shown or saved.
import base64, json, os, re, subprocess, sys, tempfile, time, urllib.parse, urllib.request
from databricks.sdk import WorkspaceClient
here, script, out, app = sys.argv[1:5]
# The job runs through a notebook wrapper where the file name global is undefined (run 615658122329238); the scripts folder is argv[1].
sys.path.insert(0, here)
from walk_token import TokenFile
import owned_cleanup, signal

extra = sys.argv[5:]
w = WorkspaceClient()
cid = w.dbutils.secrets.get("inspire_walk", "client_id")
cs = w.dbutils.secrets.get("inspire_walk", "client_secret")
host = w.config.host.rstrip("/")


def mint():
    req = urllib.request.Request(host + "/oidc/v1/token", data=urllib.parse.urlencode(
        {"grant_type": "client_credentials", "scope": "all-apis"}).encode(),
        headers={"Authorization": "Basic " + base64.b64encode(f"{cid}:{cs}".encode()).decode()})
    return json.load(urllib.request.urlopen(req, timeout=30))["access_token"]


# REQ-515: the token lasts about an hour; a long walk reads the refreshed one from WALK_TOKEN_FILE.
tokfile = TokenFile(mint, os.path.join(tempfile.mkdtemp(), "walk_token"))
tokfile.start()
tok = tokfile.tokens[0]


def scrub(text):
    for s in [*tokfile.tokens, cid, cs]:
        if not s:
            continue
        text = text.replace(s, "***")
    return text


# REQ-1534: a walk appends `kind:id` to WALK_ASSET_LEDGER (assetLedger.mjs recordAsset) the moment it creates an App, job, dashboard,
# Genie space or alert; the finally below deletes them when the walk passes, fails or is killed (SIGTERM becomes SystemExit).
ledger = os.path.join(tempfile.mkdtemp(), "walk_assets.txt")
signal.signal(signal.SIGTERM, lambda *_: sys.exit(143))
DELETERS = {"app": lambda i: w.apps.delete(i), "job": lambda i: w.jobs.delete(int(i)), "genie": lambda i: w.genie.trash_space(i),
            "dashboard": lambda i: w.lakeview.trash(i), "alert": lambda i: w.alerts.delete(i), "schema": lambda i: w.schemas.delete(i)}
env = {**os.environ, "WALK_ASSET_LEDGER": ledger, "WALK_TOKEN": tok, "WALK_TOKEN_FILE": tokfile.path, "WALK_APP": app.rstrip("/"), "WALK_HOST": host}
LISTERS = {"app": lambda: [x.name for x in w.apps.list()], "job": lambda: [str(x.job_id) for x in w.jobs.list()],
           "genie": lambda: [x.space_id for x in w.genie.list_spaces().spaces or []], "dashboard": lambda: [x.dashboard_id for x in w.lakeview.list()],
           "alert": lambda: [x.id for x in w.alerts.list()]}
# REQ-1534: snapshot what exists before the walk; the teardown deletes only the recorded set minus this snapshot and never the App being walked.
# A failed snapshot means nothing is deleted (a teardown without it could remove an asset that was there before).
try:
    existing = owned_cleanup.snapshot(LISTERS, print)
except Exception as e:
    print(f"asset snapshot failed ({str(e)[:200]}): teardown disabled")
    DELETERS = {}
    existing = frozenset()
t0 = time.time()
ansi = re.compile(r"\x1b\[[0-9;]*m")
p = None
# The teardown runs here, in the parent: the walk child is stopped first (its process group), so a SIGKILL of the child still cleans up.
with owned_cleanup.teardown_guard(ledger, DELETERS, print, existing, owned_cleanup.walked_app_name(app), stop=lambda: owned_cleanup.stop_child(p)):
    p = subprocess.Popen(["bash", os.path.join(here, "walk_task.sh"), here, script, out, *extra],
                         stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, env=env, start_new_session=True)
    lines = [scrub(ansi.sub("", line)) for line in p.stdout]
    rc = p.wait()
os.makedirs(out, exist_ok=True)
with open(os.path.join(out, "walk.log"), "w") as fh:
    fh.write("".join(lines))
    fh.write(f"asset teardown ledger: {sorted(owned_cleanup.owned_names(ledger))}\n")
print("".join(lines[-200:]))
print(f"walk {script} rc={rc} in {time.time() - t0:.0f} s; results in {out}")
if rc != 0:
    raise SystemExit(f"walk {script} red rc={rc}")
