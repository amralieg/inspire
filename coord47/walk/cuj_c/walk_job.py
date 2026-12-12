# Databricks serverless entry point for one walk task.
# Args: SCRIPT_DIR SCRIPT OUT APP_URL [script args...]
# Reads the walk SP (secret scope inspire_walk, keys client_id/client_secret) with dbutils inside the job, mints an
# OAuth client-credentials token and hands it to the walk only through the environment. Values are never printed:
# the log is scrubbed of the token, client id and secret before it is shown or saved.
import base64, json, os, re, subprocess, sys, tempfile, threading, time, urllib.parse, urllib.request
from databricks.sdk import WorkspaceClient

here, script, out, app = sys.argv[1:5]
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


tok = mint()
secrets = [s for s in (tok, cid, cs) if s]


def refresh_token():  # the token lives 1 h and a build seed walk runs longer: re-mint every 20 min into a file the walk reads (c63 seedfix)
    while True:
        time.sleep(1200)
        try:
            t = mint()
            secrets.append(t)
            with open(tokfile + ".tmp", "w") as fh:
                fh.write(t)
            os.replace(tokfile + ".tmp", tokfile)
        except Exception as exc:
            print(f"token refresh failed: {type(exc).__name__}", flush=True)



def scrub(text):
    for s in secrets:
        text = text.replace(s, "***")
    return text


try:  # record the App version served (agentVersion of /api/health) next to the results; the token only goes in the header
    hr = urllib.request.Request(app.rstrip("/") + "/api/health", headers={"Authorization": "Bearer " + tok})
    health = json.load(urllib.request.urlopen(hr, timeout=30))
    ver = health.get("agentVersion")
    # frontendBuild lives on /api/defaults (server.js ~1671), not /api/health: it tells builds apart while agentVersion is the same (c49)
    dr = urllib.request.Request(app.rstrip("/") + "/api/defaults", headers={"Authorization": "Bearer " + tok})
    bundle = (json.load(urllib.request.urlopen(dr, timeout=30)).get("frontendBuild") or {}).get("jsBundle")
except Exception as exc:
    # c52 b179: an APP_URL without /api/health is not the Inspire app (b170 passed the generated App here: 6 false reds)
    raise SystemExit(f"APP_URL {app} is not an Inspire app (/api/health: {type(exc).__name__}); pass a generated App as a script arg after --")
os.makedirs(out, exist_ok=True)
with open(os.path.join(out, "app_version.json"), "w") as fh:
    json.dump({"agentVersion": ver, "jsBundle": bundle}, fh)
tokfile = os.path.join(tempfile.mkdtemp(), "walk_token")
with open(os.open(tokfile, os.O_WRONLY | os.O_CREAT, 0o600), "w") as fh:
    fh.write(tok)
threading.Thread(target=refresh_token, daemon=True).start()
env = {**os.environ, "WALK_TOKEN": tok, "WALK_TOKEN_FILE": tokfile, "WALK_APP": app.rstrip("/"), "WALK_HOST": host}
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
