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
from walk_policy import red_reason, refuse_walk_script
from walk_teardown import api_for_sdk, run_with_teardown, walk_markers

extra = sys.argv[5:]
refuse_walk_script(script if os.path.isfile(script) else os.path.join(here, script))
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


env = {**os.environ, "WALK_TOKEN": tok, "WALK_TOKEN_FILE": tokfile.path, "WALK_APP": app.rstrip("/"), "WALK_HOST": host,
       "WALK_SESSION_FILE": os.path.join(out, "session_ids.txt")}
t0 = time.time()
ansi = re.compile(r"\x1b\[[0-9;]*m")


def walk():
    p = subprocess.Popen(["bash", os.path.join(here, "walk_task.sh"), here, script, out, *extra],
                         stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, env=env)
    return [scrub(ansi.sub("", line)) for line in p.stdout], p.wait()


# REQ-1560: every App, job, dashboard, Genie space and alert the walk made is deleted in a finally step, also when the walk throws.
lines, rc = run_with_teardown(walk, api_for_sdk(w), walk_markers(os.path.basename(out.rstrip("/")), env["WALK_SESSION_FILE"]), log=lambda m: print(scrub(m)))
os.makedirs(out, exist_ok=True)
with open(os.path.join(out, "walk.log"), "w") as fh:
    fh.write("".join(lines))
print("".join(lines[-200:]))
print(f"walk {script} rc={rc} in {time.time() - t0:.0f} s; results in {out}")
if rc != 0:
    raise SystemExit(red_reason(script, rc, lines))
