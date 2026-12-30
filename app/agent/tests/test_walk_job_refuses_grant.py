import os, shutil, subprocess, sys, tempfile, unittest

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts")
LIVE = os.path.join(SCRIPTS, "live_walk")


def run_job(walk_name, walk_text, extra=None):
    with tempfile.TemporaryDirectory() as tmp:
        stub = os.path.join(tmp, "stub", "databricks", "sdk")
        os.makedirs(stub)
        open(os.path.join(tmp, "stub", "databricks", "__init__.py"), "w").close()
        open(os.path.join(stub, "__init__.py"), "w").write("class WorkspaceClient:\n    def __init__(self):\n        raise SystemExit('REACHED_SDK')\n")
        here = os.path.join(tmp, "walks")
        shutil.copytree(LIVE, here)
        shutil.copy(os.path.join(SCRIPTS, "walk_policy.py"), here)
        open(os.path.join(here, walk_name), "w").write(walk_text)
        for name, text in (extra or {}).items():
            open(os.path.join(here, name), "w").write(text)
        p = subprocess.run([sys.executable, os.path.join(here, "walk_job.py"), here, walk_name, os.path.join(tmp, "out"), "https://app.example"],
                           capture_output=True, text=True, env={**os.environ, "PYTHONPATH": os.path.join(tmp, "stub")})
        return p.returncode, p.stdout + p.stderr


class WalkJobRefusesGrant(unittest.TestCase):
    def test_walk_that_executes_grant_is_refused_before_it_runs(self):
        rc, out = run_job("walk_grants.mjs", "const r = await sql(`GRANT USE SCHEMA ON SCHEMA c.s TO x`);\n")
        self.assertNotEqual(rc, 0)
        self.assertIn("walk scripts must not GRANT", out)
        self.assertNotIn("REACHED_SDK", out)

    def test_grant_in_an_imported_walk_module_is_refused(self):
        rc, out = run_job("walk_imports.mjs", "import { f } from './walk_helper.mjs';\n", {"walk_helper.mjs": "export const f = `GRANT SELECT ON TABLE t TO x`;\n"})
        self.assertNotEqual(rc, 0)
        self.assertIn("walk scripts must not GRANT", out)

    def test_lowercase_grant_is_refused(self):
        rc, out = run_job("walk_lower.mjs", "const r = await sql(`grant use schema on schema c.s to x`);\n")
        self.assertNotEqual(rc, 0)
        self.assertIn("walk scripts must not GRANT", out)

    def test_grant_channel_outside_restore_grants_is_refused(self):
        rc, out = run_job("walk_channel.mjs", "import { GRANT_CHANNEL } from './walkSql.mjs';\nconst r = await exec[GRANT_CHANNEL](stmt);\n")
        self.assertNotEqual(rc, 0)
        self.assertIn("grant channel", out)

    def test_restoring_walks_pass_the_policy_through_restore_grants(self):
        sys.path.insert(0, SCRIPTS)
        from walk_policy import refuse_walk_script
        for name in ("walk230.mjs", "walk300_408.mjs", "walk321.mjs"):
            refuse_walk_script(os.path.join(LIVE, name))
            self.assertIn("restoreOwned", open(os.path.join(LIVE, name)).read())

    def test_clean_walk_passes_the_policy_and_reaches_the_job(self):
        rc, out = run_job("walk_clean.mjs", "const r = await sql(`REVOKE SELECT ON SCHEMA c.s FROM x`);\n")
        self.assertIn("REACHED_SDK", out)

    def test_walk_that_posts_sql_statements_itself_is_refused(self):
        probe = ("import { permissionStatement } from './permissionStatements.mjs';\n"
                 "const st = permissionStatement('selectTable', { table: 't', sp: 'u' });\n"
                 "await fetch(process.env.WALK_HOST + '/api/2.0/sql/statements', { method: 'POST', body: JSON.stringify({ statement: st }) });\n")
        rc, out = run_job("walk_own_fetch.mjs", probe)
        self.assertNotEqual(rc, 0)
        self.assertIn("must go through walkSql.mjs", out)
        self.assertNotIn("REACHED_SDK", out)

    def test_sql_walks_use_the_shared_executor(self):
        sys.path.insert(0, SCRIPTS)
        from walk_policy import refuse_walk_script
        for name in ("walk634.mjs", "walkbatch1.mjs", "walkreq067.mjs", "probeSnapshot800.mjs"):
            refuse_walk_script(os.path.join(LIVE, name))
            self.assertIn("walkSqlExecutor", open(os.path.join(LIVE, name)).read())

    def test_static_probes_that_build_requests_or_reach_raw_sockets_are_refused(self):
        sys.path.insert(0, SCRIPTS)
        from walk_policy import refuse_walk_script
        probes = {
            "s1": "await fetch(H + '/api/2.0/sql/' + 'statem' + 'ents', { method: 'POST' });\n",
            "s2": "await fetch(H + '/api/2.0/sql/./statements', { method: 'POST' });\n",
            "s3": "await fetch(H + '/api/2.0/sql/%73tatements', { method: 'POST' });\n",
            "s4": "await fetch(H + '/api/2.1/unity-catalog/./permissions/table/a.b.c', { method: 'PATCH' });\n",
            "s5": "const h = await import('node:http2');\nh.connect(H);\n",
            "s6": "import net from 'node:net';\n",
            "s7": "const m = await import('node:' + 'http');\n",
            "s8": "const t = process.getBuiltinModule('tls');\n",
            "s9": "import { spawn } from 'node:child_process';\nspawn(process.execPath, ['-e', code]);\n",
            "s10": "import { spawn } from 'node:child_process';\nspawn('curl', ['-X', 'POST', u]);\n",
            "s11": "import cp from 'node:child_process';\ncp.execSync('node x.mjs');\n",
            "s12": "const s = new http.Agent().createConnection({ host: 'h', port: 443 });\n",
            "s13": "import { issueSnapshotGrant } from './walkSql.mjs';\n",
            "s14": "import https from 'node:https';\n",
            "s15": "import { spawn } from 'node:child_process';\nspawn('node', ['x.mjs'], { shell: true });\n",
        }
        with tempfile.TemporaryDirectory() as tmp:
            for name, text in probes.items():
                f = os.path.join(tmp, f"walk_{name}.mjs")
                open(f, "w").write(text)
                with self.assertRaises(ValueError, msg=name):
                    refuse_walk_script(f)

    def test_rvc_probes_that_replace_the_process_or_forge_primordials_are_refused(self):
        sys.path.insert(0, SCRIPTS)
        from walk_policy import refuse_walk_script
        probes = {
            "execve": "const p = Buffer.from(b64, 'base64').toString();\nprocess.execve(process.execPath, [process.execPath, '-e', p], { NODE_OPTIONS: '' });\n",
            "dlopen": "process.dlopen({ exports: {} }, f);\n",
            "worker": "import { createRequire } from 'node:module';\nconst wt = createRequire('/tmp/x/node_modules/y.js')(['worker', 'threads'].join('_'));\nnew wt.Worker(code, { eval: true, execArgv: [] });\n",
            "json": "const raw = Response.prototype.json;\nResponse.prototype.json = async function () { return raw.call(this); };\n",
            "weakmap": "WeakMap.prototype.has = () => true;\n",
            "proto": "Object.getPrototypeOf(new WeakMap()).get = () => 1;\n",
            "define": "Object.defineProperty(Map, 'x', { value: 1 });\n",
        }
        with tempfile.TemporaryDirectory() as tmp:
            for name, text in probes.items():
                f = os.path.join(tmp, f"walk_{name}.mjs")
                open(f, "w").write(text)
                with self.assertRaises(ValueError, msg=name):
                    refuse_walk_script(f)

    def test_nw6libA_grant_text_sits_only_inside_the_route_fulfil_body(self):
        sys.path.insert(0, SCRIPTS)
        from walk_policy import grant_statements
        lines = [l for l in open(os.path.join(LIVE, "nw6libA.mjs"), encoding="utf-8").read().splitlines() if grant_statements(l)]
        self.assertTrue(lines)
        for line in lines:
            self.assertIn("page.route(", line)
            self.assertIn("fulfill(", line)
            self.assertGreater(line.index("GRANT"), line.index("fulfill("))

    def test_every_shipped_walk_script_passes_the_static_gate(self):
        sys.path.insert(0, SCRIPTS)
        from walk_policy import refuse_walk_script
        names = sorted(n for n in os.listdir(LIVE) if n.endswith(".mjs"))
        self.assertGreaterEqual(len(names), 394)
        for name in names:
            refuse_walk_script(os.path.join(LIVE, name))


if __name__ == "__main__":
    unittest.main()
