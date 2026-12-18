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
# REQ-1151: the token lapses after about an hour; a thread re-mints it into a file the walk re-reads on every request (WALK_TOKEN_FILE).
token_file = os.path.join(tempfile.mkdtemp(), "walk_token")
tokens = {tok}


def write_token(t):
    tokens.add(t)
    tmp = token_file + ".tmp"
    with open(tmp, "w") as fh:
        fh.write(t)
    os.replace(tmp, token_file)


def refresh():
    while True:
        time.sleep(1500)
        try:
            write_token(mint())
        except Exception:
            pass  # the next round retries; the previous token stays in the file


write_token(tok)
threading.Thread(target=refresh, daemon=True).start()



def scrub(text):
    for s in [*tokens, cid, cs]:
        if not s:
            continue
        text = text.replace(s, "***")
    return text


env = {**os.environ, "WALK_TOKEN": tok, "WALK_TOKEN_FILE": token_file, "WALK_APP": app.rstrip("/"), "WALK_HOST": host}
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
