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


if __name__ == "__main__":
    unittest.main()
