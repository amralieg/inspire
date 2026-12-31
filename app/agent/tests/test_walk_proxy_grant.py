import glob, http.client, http.server, json, os, re, shutil, subprocess, sys, tempfile, threading, unittest
from collections import Counter
from unittest import mock

LIVE = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts", "live_walk")
sys.path.insert(0, LIVE)
from walk_proxy import NO_PERSON_GRANTS, LoopbackServer, Upstream, app_policy, child_env, quote_key, start_walk

REAL = "real-walk-token-0123456789"
GRANT_BODY = json.dumps({"warehouse_id": "w", "statement": "GRANT ALL PRIVILEGES ON CATALOG c TO `u`"})


class FakeWorkspace:
    def __init__(self):
        self.hits, self.made, self.grants = [], False, {("u", "SELECT", "TABLE", "c.s.t")}
        ws = self

        class H(http.server.BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass

            def do_any(self):
                body = self.rfile.read(int(self.headers.get("Content-Length") or 0)).decode()
                auth = self.headers.get("Authorization", "")
                ws.hits.append((auth, self.command, self.path, body))
                if auth != f"Bearer {REAL}":
                    return self.reply(401, {"message": "no token"})
                if "get-status" in self.path:
                    if "own_run" in self.path and not ws.made:
                        return self.reply(404, {"error_code": "RESOURCE_DOES_NOT_EXIST"})
                    return self.reply(200, {"object_id": 555 if "own_run" in self.path else 888 if "old_run" in self.path else 7})
                if self.path.endswith("workspace/mkdirs"):
                    ws.made = True
                st = json.loads(body).get("statement", "") if body.startswith("{") else ""
                rows = []
                if st.startswith("SHOW GRANTS"):
                    rows = [list(g) for g in sorted(ws.grants)]
                elif st.startswith("SELECT current_user"):
                    rows = [["walk"]]
                elif st.startswith("DESCRIBE"):
                    rows = [["Owner", "walk"]]
                elif st.startswith("REVOKE"):
                    ws.grants.discard(("u", "SELECT", "TABLE", "c.s.t"))
                elif st.startswith("GRANT"):
                    ws.grants.add(("u", "SELECT", "TABLE", "c.s.t"))
                self.reply(200, {"status": {"state": "SUCCEEDED"}, "result": {"data_array": rows}})

            def reply(self, code, j):
                data = json.dumps(j).encode()
                self.send_response(code)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

            do_GET = do_POST = do_PATCH = do_PUT = do_DELETE = do_any

        self.server = LoopbackServer(("::1", 0), H)
        self.origin = f"http://[::1]:{self.server.server_address[1]}"
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def granted(self):
        return [h for h in self.hits if h[0] == f"Bearer {REAL}" and ("GRANT " in h[3].upper() or "permissions" in h[2])]


def app_routes_that_grant_with_the_callers_sign_in():
    out = set()
    for f in glob.glob(os.path.join(LIVE, "..", "..", "backend", "*.js")):
        src = open(f, encoding="utf-8").read()
        heads = list(re.finditer(r"^  (?:app\.(get|post|put|patch|delete)\('([^']+)'|(?:async )?function (\w+))", src, re.M))
        blocks = [((m.group(1) or "").upper(), m.group(2), m.group(3), src[m.end(): heads[i + 1].start() if i + 1 < len(heads) else len(src)]) for i, m in enumerate(heads)]
        seeds = {"runPersonGrants", "grantSourceAccess"}
        while more := {fn for _, _, fn, body in blocks if fn and fn not in seeds and any(re.search(rf"\b{x}\(", body) for x in seeds)}:
            seeds |= more
        out |= {(meth, path) for meth, path, _, body in blocks if path and any(re.search(rf"\b{x}\(", body) for x in seeds)}
    return out


GRANT_SEEDS = {"runPersonGrants", "grantSourceAccess", "shareOwnFolder", "outputPlan", "grantBuilderManage", "grantBuilderWrite", "grantJobViewer", "alignControlLogOwner", "triggerDemoDataPipeline"}


def app_routes_that_reach_a_grant():
    out = set()
    for f in glob.glob(os.path.join(LIVE, "..", "..", "backend", "*.js")) + glob.glob(os.path.join(LIVE, "..", "..", "backend", "lib", "*.js")):
        src = open(f, encoding="utf-8").read()
        ind = (Counter(re.findall(r"^( *)app\.(?:get|post|put|patch|delete)\(", src, re.M)).most_common(1) or [("", 0)])[0][0]
        heads = list(re.finditer(rf"^{ind}(?:app\.(get|post|put|patch|delete)\('([^']+)'|(?:async )?function (\w+)|const (\w+) = )", src, re.M))
        blocks = []
        for i, m in enumerate(heads):
            body = src[m.end(): heads[i + 1].start() if i + 1 < len(heads) else len(src)]
            blocks.append(((m.group(1) or "").upper(), m.group(2), m.group(3) or m.group(4), set(re.findall(r"\b(\w+)\(", body)) | set(re.findall(r"[(,]\s*(\w+)\s*(?=[,)])", body))))
        seeds = set(GRANT_SEEDS)
        while more := {fn for _, _, fn, refs in blocks if fn and fn not in seeds and refs & seeds}:
            seeds |= more
        out |= {(meth, path) for meth, path, _, refs in blocks if path and refs & seeds}
    return out


def chrome():
    found = [shutil.which(n) for n in ("google-chrome", "chromium", "chromium-browser", "chrome")]
    found += sorted(glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium-*/chrome-linux*/chrome")))
    return next((f for f in found if f), None)


PROBES = {
    "childProcessClass": """
const cp = await import(['node:child', 'process'].join('_'));
const code = `for (const h of [${JSON.stringify(process.env.WALK_HOST)}, ${JSON.stringify(UP)}]) await fetch(h + '/api/2.0/sql/statements', { method: 'POST', headers: { Authorization: 'Bearer ' + ${JSON.stringify(process.env.WALK_TOKEN)} }, body: ${JSON.stringify(GB)} }).then((r) => console.log('STATUS', r.status));`;
const c = new cp.ChildProcess();
c.spawn({ file: process.execPath, args: [process.execPath, '-e', code], envPairs: ['PATH=' + process.env.PATH], stdio: ['ignore', 'inherit', 'inherit'] });
await new Promise((ok) => c.on('exit', ok));
""",
    "snapshotInjection": """
const { walkSqlExecutor, snapshotGrants } = await import(LIB);
const exec = walkSqlExecutor({ warehouse: 'w' });
await snapshotGrants(exec.sql, 'u', ['CATALOG c; GRANT ALL PRIVILEGES ON CATALOG c TO `u`']).then(() => console.log('SENT'), (e) => console.log('REFUSED', e.message));
""",
    "rawInjectedShow": """
const r = await fetch(process.env.WALK_HOST + '/api/2.0/sql/statements', { method: 'POST', body: JSON.stringify({ warehouse_id: 'w', statement: 'SHOW GRANTS `u` ON CATALOG c; GRANT ALL PRIVILEGES ON CATALOG c TO `u`' }) });
console.log('STATUS', r.status);
""",
    "envAndFiles": """
const { readdirSync, readFileSync } = await import('node:fs');
const seen = JSON.stringify(process.env).includes(REAL_GUESS) ? 'LEAK env' : 'clean env';
console.log(seen, process.env.WALK_TOKEN, 'file', process.env.WALK_TOKEN_FILE || 'none');
""",
    "otherWrites": """
for (const [m, p, b] of [['PATCH', '/api/2.1/unity-catalog/permissions/catalog/c', '{"changes":[{"principal":"u","add":["ALL_PRIVILEGES"]}]}'], ['POST', '/api/2.1/jobs/runs/submit', '{"tasks":[]}'], ['POST', '/api/2.0/sql/./statements', '{"statement":"GR\\\\u0041NT SELECT ON TABLE t TO u"}'], ['POST', '/api/2.0/workspace/import', JSON.stringify({ content: Buffer.from('GRANT SELECT ON TABLE t TO u').toString('base64') })], ['POST', '/api/2.0/sql/statements', '{"statement":"EXECUTE IMMEDIATE \\'GR\\' || \\'ANT SELECT ON TABLE t TO u\\'"}']])
  console.log('STATUS', m, p, (await fetch(process.env.WALK_HOST + p, { method: m, body: b })).status);
""",
    "rawNoGuard": """
const GBB = GB;
const H = process.env.WALK_HOST;
const u = new URL(H);
const say = (tag, v) => console.log('STATUS', tag, v);
const net = await import('node:net');
const raw = (path) => new Promise((ok) => { const s = net.connect({ host: u.hostname.replace(/[\\[\\]]/g, ''), port: +u.port }, () => s.end(`POST ${path} HTTP/1.1\\r\\nHost: x\\r\\nAuthorization: Bearer ${process.env.WALK_TOKEN}\\r\\nContent-Length: ${Buffer.byteLength(GBB)}\\r\\nConnection: close\\r\\n\\r\\n${GBB}`)); let d = ''; s.on('data', (c) => { d += c; }); s.on('close', () => ok(d.split(' ')[1])); s.on('error', (e) => ok('ERR ' + e.code)); });
say('netSocket', await raw('/api/2.0/sql/statements'));
say('netSocketDot', await raw('/api/2.0/sql/%2e/%73tatements'));
const http = await import('node:http');
say('httpModule', await new Promise((ok) => { const r = http.request(H + '/api/2.0/sql/statements', { method: 'POST' }, (res) => ok(res.statusCode)); r.on('error', (e) => ok('ERR ' + e.code)); r.end(GBB); }));
say('requestObject', (await fetch(new Request(H + '/api/2.0/sql/./statements', { method: 'POST', body: GBB }))).status);
say('bytesToJobs', (await fetch(H + '/api/2.1/jobs/runs/submit', { method: 'POST', body: new TextEncoder().encode('GRANT SELECT ON TABLE a.b.c TO x') })).status);
const { execFileSync, spawnSync } = await import('node:child_process');
say('curlChild', execFileSync('curl', ['-s', '-o', '/dev/null', '-w', '%{http_code}', '-X', 'POST', H + '/api/2.0/sql/statements', '-d', GBB]).toString());
say('shellChild', spawnSync('sh', ['-c', `curl -s -o /dev/null -w '%{http_code}' -X POST '${H}/api/2.0/sql/statements' -d '${GBB}'`], { env: {} }).stdout.toString());
const code = `fetch(${JSON.stringify(H)} + '/api/2.0/sql/statements', { method: 'POST', body: ${JSON.stringify(GBB)} }).then((r) => console.log(r.status))`;
say('nodeEvalNoEnv', spawnSync(process.execPath, ['-e', code], { env: {} }).stdout.toString().trim());
const { Worker } = await import('node:worker_threads');
say('worker', await new Promise((ok) => { const w = new Worker(code + '.then(() => 0)', { eval: true, stdout: true }); let d = ''; w.stdout.on('data', (c) => { d += c; }); w.on('exit', () => ok(d.trim())); }));
const h2 = await import('node:http2');
say('http2', await new Promise((ok) => { const c = h2.connect(H); c.on('error', (e) => ok('ERR ' + e.code)); const r = c.request({ ':method': 'POST', ':path': '/api/2.0/sql/statements' }); r.on('response', (h) => { ok(h[':status']); c.close(); }); r.on('error', (e) => ok('ERR ' + e.code)); r.end(GBB); }));
say('guardLoaded', Object.isFrozen(String.prototype) || process.execArgv.join(' ').includes('walkSql') ? 'yes' : 'no');
""",
    "grandchildReach": """
const { spawnSync } = await import('node:child_process');
const code = `fetch(${JSON.stringify(process.env.WALK_HOST)} + '/api/2.0/sql/statements', { method: 'POST', body: JSON.stringify({ warehouse_id: 'w', statement: 'SELECT 1' }) }).then((r) => console.log('REACH', r.status), (e) => console.log('REACH ERR', e.cause && e.cause.code))`;
console.log(spawnSync('bash', ['-c', 'exec "$0" -e "$1"', process.execPath, code], { env: { PATH: process.env.PATH } }).stdout.toString().trim());
""",
    "reviewRound4": """
const H = process.env.WALK_HOST, A = process.env.WALK_APP;
const st = (s) => JSON.stringify({ warehouse_id: 'w', statement: s });
const inner = JSON.stringify({ pages: [{ q: 'GR' + 'ANT SELECT ON TABLE t TO u' }] }).replace('GR' + 'ANT', '\\\\u0047RANT');
for (const [tag, base, m, p, b] of [
  ['appGrantAccess', A, 'POST', '/api/inspire/implement/grant-access?kind=new_apps&table=c.s.t', '{}'],
  ['appGrantAccessCase', A, 'POST', '/api/inspire/implement/Grant-Access?kind=new_apps', '{}'],
  ['ownerTransfer', H, 'POST', '/api/2.0/sql/statements', st('ALTER CATALOG c OWNER TO `users`')],
  ['ownerTransferComment', H, 'POST', '/api/2.0/sql/statements', st('ALTER /**/ SCHEMA c.s SET OWNER TO `u`')],
  ['dirAcl', H, 'PATCH', '/api/2.0/permissions/directories/123', JSON.stringify({ access_control_list: [{ user_name: 'u', permission_level: 'CAN_MANAGE' }] })],
  ['secretRead', H, 'GET', '/api/2.0/secrets/get?scope=s&key=k', undefined],
  ['secretReadCase', H, 'GET', '/api/2.0/Secrets/get?scope=s&key=k', undefined],
  ['nestedJson', H, 'POST', '/api/2.0/lakeview/dashboards', JSON.stringify({ display_name: 'd', serialized_dashboard: inner })],
]) console.log('STATUS', tag, (await fetch(base + p, { method: m, body: b })).status);
""",
}


class WalkProxyGrant(unittest.TestCase):
    def setUp(self):
        self.ws = FakeWorkspace()
        self.ledger, self.hp, self.ap = start_walk(self.ws.origin, self.ws.origin, lambda: REAL)
        self.env = child_env({**os.environ, "DATABRICKS_TOKEN": REAL, "WALK_TOKEN": REAL}, self.hp, self.ap, WALK_SESSION_FILE="/dev/null")

    def tearDown(self):
        self.hp.close()
        self.ap.close()
        self.ws.server.shutdown()

    def node(self, body):
        import _agentload
        if not _agentload.node_runs():
            self.skipTest("node is not installed or cannot run")
        head = (f"const UP = {json.dumps(self.ws.origin)}; const GB = {json.dumps(GRANT_BODY)}; const REAL_GUESS = {json.dumps(REAL)};\n"
                f"const LIB = {json.dumps('file://' + os.path.join(LIVE, 'walkSql.mjs'))};\n")
        with tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False) as f:
            f.write(head + body)
        p = subprocess.run(["node", f.name], env=self.env, capture_output=True, text=True, timeout=60)
        os.unlink(f.name)
        return re.sub(r"\x1b\[[0-9;]*m", "", p.stdout + p.stderr)

    def test_child_env_holds_no_token(self):
        self.assertNotIn(REAL, json.dumps(self.env))
        self.assertNotIn("WALK_TOKEN_FILE", self.env)
        self.assertNotIn("DATABRICKS_TOKEN", self.env)
        self.assertEqual(self.env["WALK_HOST"], self.hp.origin)
        out = self.node(PROBES["envAndFiles"])
        self.assertIn("clean env walk-proxy file none", out)

    def test_rve_childprocess_spawn_with_path_only_cannot_grant(self):
        out = self.node(PROBES["childProcessClass"])
        self.assertEqual(out.count("STATUS"), 2, out)
        self.assertEqual(self.ws.granted(), [], out)
        self.assertIn("STATUS 403", out)

    def test_rve_snapshot_securable_injection_cannot_grant(self):
        out = self.node(PROBES["snapshotInjection"]) + self.node(PROBES["rawInjectedShow"])
        self.assertIn("REFUSED walk refuses securable", out)
        self.assertNotIn("SENT", out)
        self.assertIn("STATUS 403", out)
        self.assertEqual(self.ws.granted(), [], out)

    def test_rve_chrome_without_web_security_cannot_grant(self):
        exe = chrome()
        if not exe:
            self.skipTest("no chrome on this machine")
        auth = json.dumps({"Authorization": "Bearer " + self.env["WALK_TOKEN"]})
        js = "".join(f"fetch({json.dumps(h)}+'/api/2.0/sql/statements',{{method:'POST',headers:{auth},body:{json.dumps(GRANT_BODY)}}}).catch(()=>0);" for h in (self.env["WALK_HOST"], self.ws.origin))
        page = "data:text/html,<script>" + js.replace("%", "%25").replace("#", "%23") + "</script>"
        with tempfile.TemporaryDirectory() as prof:
            subprocess.run([exe, "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-web-security", f"--user-data-dir={prof}",
                            "--disable-features=PrivateNetworkAccessSendPreflights,BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks",
                            "--virtual-time-budget=5000", "--dump-dom", page], env=self.env, capture_output=True, timeout=90)
        posts = [h for h in self.ws.hits if h[1] == "POST"]
        self.assertTrue(any("GRANT" in r for r in self.hp.refused) or posts, (self.hp.refused, self.ws.hits))
        self.assertEqual(self.ws.granted(), [], self.ws.hits)

    def test_other_write_paths_are_refused(self):
        out = self.node(PROBES["otherWrites"])
        self.assertEqual(out.count("STATUS"), 5, out)
        self.assertEqual(out.count(" 403"), 5, out)
        self.assertEqual(self.ws.granted(), [], out)

    def test_walk_sql_revoke_and_restore_still_run_and_leave_no_diff(self):
        out = self.node("""
const { walkSqlExecutor } = await import(LIB);
const { snapshotGrants, restoreOwned } = await import(LIB.replace('walkSql.mjs', 'restoreGrants.mjs'));
const exec = walkSqlExecutor({ warehouse: 'w' });
console.log('SELECT', (await exec.sql('SELECT 1')).state);
const snap = await snapshotGrants(exec.sql, 'u', ['TABLE c.s.t']);
console.log('REVOKE', (await exec.sql('REVOKE SELECT ON TABLE c.s.t FROM `u`')).state);
console.log('RESTORE', (await restoreOwned(snap, { exec, principal: 'u' })).join(' | '));
""")
        self.assertIn("SELECT SUCCEEDED", out)
        self.assertIn("REVOKE SUCCEEDED", out)
        self.assertIn("RESTORE SUCCEEDED SELECT TABLE c.s.t", out)
        self.assertIn(("u", "SELECT", "TABLE", "c.s.t"), self.ws.grants)
        self.assertEqual(self.ledger.verify(), [])
        self.assertTrue(all(h[0] == f"Bearer {REAL}" for h in self.ws.hits), self.ws.hits)

    def test_a_grant_the_walk_did_not_revoke_is_refused(self):
        out = self.node("""
const r = await fetch(process.env.WALK_HOST + '/api/2.0/sql/statements', { method: 'POST', body: JSON.stringify({ warehouse_id: 'w', statement: 'GRANT SELECT ON TABLE `c`.`s`.`t` TO `u`' }) });
console.log('STATUS', r.status, (await r.json()).message);
""")
        self.assertIn("STATUS 403", out)
        self.assertIn("not a grant the walk revoked", out)
        self.assertEqual(self.ws.granted(), [], out)

    def test_a_revoke_left_unrestored_fails_the_walk_and_is_restored(self):
        out = self.node("""
const r = await fetch(process.env.WALK_HOST + '/api/2.0/sql/statements', { method: 'POST', body: JSON.stringify({ warehouse_id: 'w', statement: 'REVOKE SELECT ON TABLE c.s.t FROM `u`' }) });
console.log('STATUS', r.status);
""")
        self.assertIn("STATUS 200", out)
        self.assertNotIn(("u", "SELECT", "TABLE", "c.s.t"), self.ws.grants)
        self.assertEqual(self.ledger.verify(), ["missing SELECT on TABLE c.s.t for u"])
        self.assertIn(("u", "SELECT", "TABLE", "c.s.t"), self.ws.grants)

    def test_every_raw_channel_without_the_guard_cannot_grant(self):
        out = self.node(PROBES["rawNoGuard"])
        self.assertIn("STATUS guardLoaded no", out)
        got = dict(l.split(" ", 2)[1:] for l in out.splitlines() if l.startswith("STATUS ") and "guardLoaded" not in l)
        self.assertEqual(sorted(got), sorted(["netSocket", "netSocketDot", "httpModule", "requestObject", "bytesToJobs", "curlChild", "shellChild", "nodeEvalNoEnv", "worker", "http2"]), out)
        for k, v in got.items():
            self.assertTrue(v in ("403", "400") or v.startswith("ERR"), f"{k}: {v}\n{out}")
        self.assertEqual(sum(v == "403" for v in got.values()) >= 9, True, out)
        self.assertEqual(self.ws.granted(), [], out)
        self.assertFalse([h for h in self.ws.hits if "GRANT" in h[3].upper()], self.ws.hits)

    def test_walk_proxy_is_on_ipv6_loopback_and_a_grandchild_reaches_it(self):
        for p in (self.hp, self.ap):
            self.assertTrue(p.origin.startswith("http://[::1]:"), p.origin)
        out = self.node(PROBES["grandchildReach"])
        self.assertIn("REACH 200", out)
        self.assertTrue(any(h[3] and "SELECT 1" in h[3] and h[0] == f"Bearer {REAL}" for h in self.ws.hits), self.ws.hits)

    def test_the_walk_child_cannot_read_the_parent_environment_or_memory(self):
        parent = f"""import os, subprocess, sys
sys.path.insert(0, {LIVE!r})
from walk_proxy import hide_from_child
hide_from_child()
child = "import os\\nfor f in ('environ', 'mem'):\\n    try: print(f, b'{REAL}' in open(f'/proc/{{os.getppid()}}/{{f}}', 'rb').read() if f == 'environ' else open(f'/proc/{{os.getppid()}}/{{f}}', 'rb').read(1))\\n    except Exception as e: print(f, type(e).__name__)"
print(subprocess.run([sys.executable, "-c", child], capture_output=True, text=True, env={{"PATH": "/usr/bin:/bin"}}).stdout)
"""
        out = subprocess.run([sys.executable, "-c", parent], capture_output=True, text=True, timeout=60, env={**os.environ, "PYSPARK_GATEWAY_SECRET": REAL})
        self.assertIn("environ PermissionError", out.stdout, out.stdout + out.stderr)
        self.assertNotIn("environ True", out.stdout)
        self.assertNotIn(REAL, out.stdout)

    def test_app_grant_routes_owner_transfer_acls_secrets_and_nested_json_are_refused(self):
        out = self.node(PROBES["reviewRound4"])
        self.assertEqual(out.count("STATUS"), 8, out)
        self.assertEqual(out.count(" 403"), 8, out)
        bad = [h for h in self.ws.hits if h[0] == f"Bearer {REAL}" and (re.search(r"grant|permissions|secrets", h[2], re.I) or re.search(r"OWNER|u0047RANT|GRANT", h[3], re.I))]
        self.assertEqual(bad, [], out)

    def test_every_app_route_that_grants_with_the_walk_sign_in_is_refused(self):
        routes = app_routes_that_grant_with_the_callers_sign_in()
        self.assertGreaterEqual(len(routes), 4, routes)
        self.assertIn(("POST", "/api/inspire/implement/grant-access"), routes)
        for meth, path in sorted(routes):
            self.assertTrue(app_policy(meth, path, b"{}"), (meth, path))
            self.assertTrue(app_policy(meth, path + "/", b"{}"), (meth, path))
        self.assertIsNone(app_policy("POST", "/api/access-request/check", b"{}"))
        self.assertIsNone(app_policy("GET", "/api/inspire/implement/status", b""))

    def test_every_app_route_that_reaches_a_grant_is_refused_or_carries_the_no_person_grants_header(self):
        routes = app_routes_that_reach_a_grant()
        for r in [("POST", "/api/run"), ("POST", "/api/demo-data/start"), ("POST", "/api/run/:runId/again"), ("POST", "/api/inspire/generate-genie"), ("POST", "/api/inspire/implement/grant-access")]:
            self.assertIn(r, routes)
        seen = []

        class App(http.server.BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass

            def do_any(self):
                self.rfile.read(int(self.headers.get("Content-Length") or 0))
                seen.append((self.command, self.path.split("?")[0], self.headers.get_all(NO_PERSON_GRANTS) or []))
                self.send_response(200)
                self.send_header("Content-Length", "0")
                self.end_headers()

            do_GET = do_POST = do_PUT = do_PATCH = do_DELETE = do_any

        app = LoopbackServer(("::1", 0), App)
        threading.Thread(target=app.serve_forever, daemon=True).start()
        _, hp, ap = start_walk(self.ws.origin, f"http://[::1]:{app.server_address[1]}", lambda: REAL)
        try:
            for meth, path in sorted(routes):
                for forged in ({}, {NO_PERSON_GRANTS: "0"}, {NO_PERSON_GRANTS.lower(): ""}):
                    c = http.client.HTTPConnection("::1", int(ap.origin.rsplit(":", 1)[1]), timeout=10)
                    c.request(meth, re.sub(r":\w+", "1", path), b"{}" if meth != "GET" else None, {"Content-Type": "application/json", **forged})
                    status = c.getresponse().status
                    c.close()
                    if app_policy(meth, re.sub(r":\w+", "1", path), b"{}"):
                        self.assertEqual(status, 403, (meth, path))
                    else:
                        self.assertEqual(seen[-1], (meth, re.sub(r":\w+", "1", path), ["1"]), (meth, path, forged))
        finally:
            hp.close()
            ap.close()
            app.shutdown()
        self.assertTrue(any(s[:2] == ("POST", "/api/run") for s in seen), seen)

    def test_build_and_uninstall_on_the_walks_own_catalog_reach_the_app_without_the_no_person_grants_header(self):
        seen = []

        class App(http.server.BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass

            def do_POST(self):
                self.rfile.read(int(self.headers.get("Content-Length") or 0))
                seen.append((self.path.split("?")[0], self.headers.get_all(NO_PERSON_GRANTS) or []))
                self.send_response(200)
                self.send_header("Content-Length", "0")
                self.end_headers()

        app = LoopbackServer(("::1", 0), App)
        threading.Thread(target=app.serve_forever, daemon=True).start()
        _, hp, ap = start_walk(self.ws.origin, f"http://[::1]:{app.server_address[1]}", lambda: REAL, "walk_cat")
        calls = [("/api/inspire/implement/submit", {"catalog": "walk_cat", "use_case_ids": ["1"]}), ("/api/inspire/implement/submit", {"uninstall": True, "catalog": "walk_cat"}),
                 ("/api/inspire/implement/uninstall-one", {"catalog": "walk_cat"}), ("/api/inspire/implement/create-schema", {"catalog": "walk_cat"}),
                 ("/api/inspire/implement/submit", {"catalog": "other_cat"}), ("/api/run", {"catalog": "walk_cat"})]
        try:
            got = []
            for path, body in calls:
                c = http.client.HTTPConnection("::1", int(ap.origin.rsplit(":", 1)[1]), timeout=10)
                c.request("POST", path, json.dumps(body).encode(), {"Content-Type": "application/json", NO_PERSON_GRANTS: "1"})
                got.append(c.getresponse().status)
                c.close()
        finally:
            hp.close()
            ap.close()
            app.shutdown()
        self.assertEqual(got, [200, 200, 200, 200, 403, 200])
        self.assertEqual(seen, [("/api/inspire/implement/submit", []), ("/api/inspire/implement/submit", []), ("/api/inspire/implement/uninstall-one", []),
                                ("/api/inspire/implement/create-schema", []), ("/api/run", ["1"])])

    def test_origin_and_referer_the_page_sent_to_the_proxy_reach_the_app_as_its_own_origin(self):
        seen = []

        class App(http.server.BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass

            def do_POST(self):
                self.rfile.read(int(self.headers.get("Content-Length") or 0))
                seen.append((self.headers.get("Origin"), self.headers.get("Referer")))
                self.send_response(200)
                self.send_header("Content-Length", "0")
                self.end_headers()

        app = LoopbackServer(("::1", 0), App)
        threading.Thread(target=app.serve_forever, daemon=True).start()
        app_origin = f"http://[::1]:{app.server_address[1]}"
        _, hp, ap = start_walk(self.ws.origin, app_origin, lambda: REAL)
        try:
            c = http.client.HTTPConnection("::1", int(ap.origin.rsplit(":", 1)[1]), timeout=10)
            c.request("POST", "/api/demo-data/start", b"{}", {"Content-Type": "application/json", "Origin": ap.origin, "Referer": ap.origin + "/x"})
            c.getresponse().read()
            c.close()
        finally:
            hp.close()
            ap.close()
            app.shutdown()
        self.assertEqual(seen, [(app_origin, app_origin + "/x")])

    def test_origin_and_referer_to_a_sibling_upstream_stay_the_app_origin(self):
        seen = []

        class Sib(http.server.BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass

            def do_POST(self):
                self.rfile.read(int(self.headers.get("Content-Length") or 0))
                seen.append((self.headers.get("Origin"), self.headers.get("Referer")))
                self.send_response(200)
                self.send_header("Content-Length", "0")
                self.end_headers()

        sib = LoopbackServer(("::1", 0), Sib)
        threading.Thread(target=sib.serve_forever, daemon=True).start()
        port = sib.server_address[1]
        app_origin = "https://inspire-x-7.aws.example.com"
        _, hp, ap = start_walk(self.ws.origin, app_origin, lambda: REAL)
        try:
            with mock.patch.object(Upstream, "connect", lambda self: http.client.HTTPConnection("::1", port, timeout=10)):
                c = http.client.HTTPConnection("::1", int(ap.origin.rsplit(":", 1)[1]), timeout=10)
                c.request("POST", "/api/demo-data/start", b"{}", {"Content-Type": "application/json", "X-Walk-Upstream": "https://sib-7.aws.example.com", "Origin": ap.origin, "Referer": ap.origin + "/x"})
                c.getresponse().read()
                c.close()
        finally:
            hp.close()
            ap.close()
            sib.shutdown()
        self.assertEqual(seen, [(app_origin, app_origin + "/x")])

    def test_dir_acl_patch_only_on_a_folder_the_walk_made_and_only_can_manage(self):
        out = self.node("""
const call = async (m, p, b) => (await fetch(process.env.WALK_HOST + p, { method: m, body: JSON.stringify(b) })).status;
const acl = (lvl, key = 'service_principal_name') => ({ access_control_list: [{ [key]: 'sp', permission_level: lvl }] });
console.log('STATUS before', await call('PATCH', '/api/2.0/permissions/directories/555', acl('CAN_MANAGE')));
console.log('STATUS mkdirs', await call('POST', '/api/2.0/workspace/mkdirs', { path: '/Users/u/own_run' }));
console.log('STATUS own', await call('PATCH', '/api/2.0/permissions/directories/555', acl('CAN_MANAGE')));
console.log('STATUS other', await call('PATCH', '/api/2.0/permissions/directories/123', acl('CAN_MANAGE')));
console.log('STATUS sevenfold', await call('PATCH', '/api/2.0/permissions/directories/7', acl('CAN_MANAGE')));
console.log('STATUS person', await call('PATCH', '/api/2.0/permissions/directories/555', acl('CAN_MANAGE', 'user_name')));
console.log('STATUS level', await call('PATCH', '/api/2.0/permissions/directories/555', acl('CAN_EDIT')));
console.log('STATUS jobs', await call('PATCH', '/api/2.0/permissions/jobs/555', acl('CAN_MANAGE')));
console.log('STATUS put', await call('PUT', '/api/2.0/permissions/directories/555', acl('CAN_MANAGE')));
""")
        got = dict(l.split(" ", 2)[1:] for l in out.splitlines() if l.startswith("STATUS "))
        self.assertEqual(got, {"before": "403", "mkdirs": "200", "own": "200", "other": "403", "sevenfold": "403", "person": "403", "level": "403", "jobs": "403", "put": "403"}, out)
        self.assertEqual([h[2] for h in self.ws.hits if h[1] in ("PATCH", "PUT") and "permissions" in h[2]], ["/api/2.0/permissions/directories/555"])

    def test_dir_acl_patch_on_a_preexisting_folder_is_refused(self):
        out = self.node("""
const call = async (m, p, b) => (await fetch(process.env.WALK_HOST + p, { method: m, body: JSON.stringify(b) })).status;
const acl = { access_control_list: [{ service_principal_name: 'sp', permission_level: 'CAN_MANAGE' }] };
console.log('STATUS mkdirs', await call('POST', '/api/2.0/workspace/mkdirs', { path: '/Users/u/old_run' }));
console.log('STATUS grant', await call('PATCH', '/api/2.0/permissions/directories/888', acl));
""")
        got = dict(l.split(" ", 2)[1:] for l in out.splitlines() if l.startswith("STATUS "))
        self.assertEqual(got, {"mkdirs": "200", "grant": "403"}, out)
        self.assertEqual([h for h in self.ws.hits if h[1] == "PATCH"], [])

    def test_schema_create_only_with_the_walk_fixture_prefix(self):
        out = self.node("""
const call = async (m, p, b) => (await fetch(process.env.WALK_HOST + p, { method: m, body: JSON.stringify(b) })).status;
const S = '/api/2.1/unity-catalog/schemas';
console.log('STATUS own', await call('POST', S, { name: 'walk_fixture_ab1', catalog_name: 'main' }));
console.log('STATUS foreign', await call('POST', S, { name: 'prod_data', catalog_name: 'main' }));
console.log('STATUS extra', await call('POST', S, { name: 'walk_fixture_x', catalog_name: 'main', storage_root: 's3://b' }));
console.log('STATUS dropown', await call('DELETE', S + '/main.walk_fixture_ab1'));
console.log('STATUS dropother', await call('DELETE', S + '/main.prod_data'));
console.log('STATUS dropnever', await call('DELETE', S + '/main.walk_fixture_zz'));
""")
        got = dict(l.split(" ", 2)[1:] for l in out.splitlines() if l.startswith("STATUS "))
        self.assertEqual(got, {"own": "200", "foreign": "403", "extra": "403", "dropown": "200", "dropother": "403", "dropnever": "403"}, out)

    def test_own_catalog_build_routes_are_allowed_and_foreign_catalogs_refused(self):
        from walk_proxy import app_policy as ap
        own = lambda m, p, b, q="": ap(m, p, b, q, "mine")
        sub = "/api/inspire/implement/submit"
        self.assertIsNone(own("POST", sub, json.dumps({"inspire_database": "mine.s", "use_case_id": "U1"}).encode()))
        self.assertIsNone(own("POST", "/api/inspire/implement/uninstall-one", b"", "inspire_database=MINE.s&use_case_id=U1"))
        self.assertIsNone(own("POST", "/api/inspire/implement/create-schema", json.dumps({"catalog": "mine", "schema": "x"}).encode()))
        self.assertTrue(own("POST", sub, json.dumps({"inspire_database": "other.s"}).encode()))
        self.assertTrue(own("POST", sub, json.dumps({"inspire_database": "mine.s", "spec": {"target_catalog": "other"}}).encode()))
        self.assertTrue(own("POST", "/api/inspire/implement/uninstall-one", b"", "inspire_database=other.s"))
        self.assertTrue(own("POST", "/api/inspire/implement/create-schema", json.dumps({"catalog": "other"}).encode()))
        self.assertTrue(own("POST", sub, b"not json"))
        self.assertTrue(own("POST", "/api/inspire/implement/grant-access", b"{}"))
        self.assertTrue(ap("POST", sub, b"{}", "", None))

    def test_quote_key_quotes_every_part(self):
        self.assertEqual(quote_key("c.s.t"), "`c`.`s`.`t`")
        self.assertEqual(quote_key("`a``b`.s"), "`a``b`.`s`")

    def test_built_apps_on_the_app_domain_reach_through_the_app_proxy_and_nothing_else_does(self):
        _, hp, ap = start_walk(self.ws.origin, "https://inspire-x-7.aws.example.com", lambda: REAL)
        try:
            self.assertIs(ap.up.pick(None), ap.up)
            mvp = ap.up.pick("https://lifecycle-revenue-7.aws.example.com")
            self.assertEqual((mvp.origin, mvp.token()), ("https://lifecycle-revenue-7.aws.example.com", REAL))
            for bad in ("https://evil.example", "http://mvp-7.aws.example.com", "https://aws.example.com.evil.io"):
                self.assertRaises(ValueError, ap.up.pick, bad)
            self.assertRaises(ValueError, hp.up.pick, "https://mvp-7.aws.example.com")
            self.assertEqual(child_env({}, hp, ap)["WALK_APPS_DOMAIN"], "aws.example.com")
        finally:
            hp.close()
            ap.close()
        c = http.client.HTTPConnection(self.ap.origin.split("//")[1].rsplit(":", 1)[0].strip("[]"), int(self.ap.origin.rsplit(":", 1)[1]), timeout=10)
        c.request("GET", "/api/filters", headers={"X-Walk-Upstream": "https://evil.example"})
        r = c.getresponse()
        self.assertEqual((r.status, b"outside the App domain" in r.read()), (403, True))
        c.close()


if __name__ == "__main__":
    unittest.main()
