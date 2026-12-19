# Databricks serverless entry point for one walk task.
# Args: SCRIPT_DIR SCRIPT OUT APP_URL [script args...]
# Reads the walk SP (secret scope inspire_walk, keys client_id/client_secret) with dbutils inside the job, mints an
# OAuth client-credentials token and hands it to the walk only through the environment. Values are never printed:
# the log is scrubbed of the token, client id and secret before it is shown or saved.
import base64, json, os, re, subprocess, sys, tempfile, threading, time, urllib.parse, urllib.request
from databricks.sdk import WorkspaceClient
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from walk_grant import grant_app_manage

here, script, out, app = sys.argv[1:5]
extra = sys.argv[5:]
w = WorkspaceClient()
cid = w.dbutils.secrets.get("inspire_walk", "client_id")
cs = w.dbutils.secrets.get("inspire_walk", "client_secret")
host = w.config.host.rstrip("/")
# REQ-189 L07: uninstall is managers-only; make the walk SP a manager of the scratch App it walks (the job owner manages it).
try:
    print(f"walk SP CAN_MANAGE on App: {grant_app_manage(w, app, cid)}")
except Exception as e:
    print(f"walk SP grant skipped: {type(e).__name__}")
def mint():
    req = urllib.request.Request(host + "/oidc/v1/token", data=urllib.parse.urlencode(
        {"grant_type": "client_credentials", "scope": "all-apis"}).encode(),
        headers={"Authorization": "Basic " + base64.b64encode(f"{cid}:{cs}".encode()).decode()})
    return json.load(urllib.request.urlopen(req, timeout=30))["access_token"]


tok = mint()
secrets = [s for s in (tok, cid, cs) if s]
# REQ-189: the token lasts about an hour, a build walk runs for hours: refresh the token file every 20 min (walks re-read WALK_TOKEN_FILE).
tok_file = os.path.join(tempfile.mkdtemp(), "walk_token")


def write_token(t):
    with open(tok_file + ".new", "w") as fh:
        fh.write(t)
    os.replace(tok_file + ".new", tok_file)


def refresher():
    while True:
        time.sleep(1200)
        try:
            t = mint()
            secrets.append(t)
            write_token(t)
        except Exception:
            pass


write_token(tok)
threading.Thread(target=refresher, daemon=True).start()


def scrub(text):
    for s in secrets:
        text = text.replace(s, "***")
    return text


env = {**os.environ, "WALK_TOKEN": tok, "WALK_TOKEN_FILE": tok_file, "WALK_APP": app.rstrip("/"), "WALK_HOST": host}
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
