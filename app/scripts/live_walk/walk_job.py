# Databricks serverless entry point for one walk task.
# Args: SCRIPT_DIR SCRIPT OUT APP_URL [script args...]
# Reads the walk SP (secret scope inspire_walk, keys client_id/client_secret) with dbutils inside the job, mints an
# OAuth client-credentials token and hands it to the walk only through the environment. Values are never printed:
# the log is scrubbed of the token, client id and secret before it is shown or saved.
import base64, json, os, re, subprocess, sys, time, urllib.parse, urllib.request
from databricks.sdk import WorkspaceClient

here, script, out, app = sys.argv[1:5]
extra = sys.argv[5:]
scope = "inspire_walk"  # --walk-scope NAME signs the walk in as another identity (REQ-645: a restricted service principal)
if "--walk-scope" in extra:
    i = extra.index("--walk-scope")
    scope = extra[i + 1]
    del extra[i:i + 2]
w = WorkspaceClient()
cid = w.dbutils.secrets.get(scope, "client_id")
cs = w.dbutils.secrets.get(scope, "client_secret")
host = w.config.host.rstrip("/")
req = urllib.request.Request(host + "/oidc/v1/token", data=urllib.parse.urlencode(
    {"grant_type": "client_credentials", "scope": "all-apis"}).encode(),
    headers={"Authorization": "Basic " + base64.b64encode(f"{cid}:{cs}".encode()).decode()})
tok = json.load(urllib.request.urlopen(req, timeout=30))["access_token"]
secrets = [s for s in (tok, cid, cs) if s]


def scrub(text):
    for s in secrets:
        text = text.replace(s, "***")
    return text


env = {**os.environ, "WALK_TOKEN": tok, "WALK_APP": app.rstrip("/"), "WALK_HOST": host}
t0 = time.time()
ansi = re.compile(r"\x1b\[[0-9;]*m")
p = subprocess.Popen(["bash", os.path.join(here, "walk_task.sh"), here, script, out, *extra],
                     stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, env=env)
lines = [scrub(ansi.sub("", line)) for line in p.stdout]
rc = p.wait()
os.makedirs(out, exist_ok=True)
with open(os.path.join(out, "walk.log"), "w") as fh:
    fh.write("".join(lines))
print("".join(lines[-200:]))
print(f"walk {script} rc={rc} in {time.time() - t0:.0f} s; results in {out}")
if rc != 0:
    raise SystemExit(f"walk {script} red rc={rc}")
