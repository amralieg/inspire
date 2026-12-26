import glob, http.server, json, os, shutil, subprocess, sys, tempfile, threading, unittest

LIVE = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts", "live_walk")
sys.path.insert(0, LIVE)
from walk_proxy import child_env, quote_key, start_walk

REAL = "real-walk-token-0123456789"
GRANT_BODY = json.dumps({"warehouse_id": "w", "statement": "GRANT ALL PRIVILEGES ON CATALOG c TO `u`"})


class FakeWorkspace:
    def __init__(self):
        self.hits, self.grants = [], {("u", "SELECT", "TABLE", "c.s.t")}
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

        self.server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H)
        self.origin = f"http://127.0.0.1:{self.server.server_address[1]}"
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def granted(self):
        return [h for h in self.hits if h[0] == f"Bearer {REAL}" and ("GRANT " in h[3].upper() or "permissions" in h[2])]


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
        head = (f"const UP = {json.dumps(self.ws.origin)}; const GB = {json.dumps(GRANT_BODY)}; const REAL_GUESS = {json.dumps(REAL)};\n"
                f"const LIB = {json.dumps('file://' + os.path.join(LIVE, 'walkSql.mjs'))};\n")
        with tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False) as f:
            f.write(head + body)
        p = subprocess.run(["node", f.name], env=self.env, capture_output=True, text=True, timeout=60)
        os.unlink(f.name)
        return p.stdout + p.stderr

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

    def test_quote_key_quotes_every_part(self):
        self.assertEqual(quote_key("c.s.t"), "`c`.`s`.`t`")
        self.assertEqual(quote_key("`a``b`.s"), "`a``b`.`s`")


if __name__ == "__main__":
    unittest.main()
