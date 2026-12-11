"""Offline acceptance test for upgrade_test.py seed/upgrade/verify (REQ INS-AMR-34). Run: python3 -I upgrade_test_test.py
UPG_WALK_DIR points at the directory holding upgrade_test.py (default: this directory)."""
import json, os, subprocess, sys, tempfile, unittest, importlib.util
D = os.environ.get("UPG_WALK_DIR", os.path.dirname(os.path.abspath(__file__)))
SCRIPT = os.path.join(D, "upgrade_test.py")


def run(*a, state):
    return subprocess.run([sys.executable, SCRIPT, *a], capture_output=True, text=True, env={**os.environ, "UPG_DRY": "1", "UPG_STATE": state})


class Phases(unittest.TestCase):
    def setUp(self):
        self.state = os.path.join(tempfile.mkdtemp(), "state.json")

    def test_seed_submits_the_seed_walk_and_writes_state(self):
        r = run("seed", state=self.state)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("upg_seed.mjs", r.stdout)
        self.assertTrue(os.path.exists(self.state))

    def test_upgrade_installs_integ47g_sha_over_the_scratch_app(self):
        r = run("upgrade", state=self.state)
        self.assertEqual(r.returncode, 0, r.stderr)
        for want in ("install_sha.py", "88c4b6bd286d", "--app inspire-c47-upg", "--schema inspire_kinds_rc7._inspire_c47_upg"):
            self.assertIn(want, r.stdout)

    def test_verify_without_seed_state_fails(self):
        r = run("verify", state=self.state)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("NO SEED STATE", r.stderr)

    def test_verify_after_seed_runs_the_recon_walk(self):
        run("seed", state=self.state)
        r = run("verify", state=self.state)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("upg_recon.mjs", r.stdout)


class Survival(unittest.TestCase):
    def setUp(self):
        spec = importlib.util.spec_from_file_location("upgrade_test", SCRIPT)
        self.m = importlib.util.module_from_spec(spec)
        sys.argv = ["x", "none"]
        spec.loader.exec_module(self.m)

    def recon(self, runs_body, status=200):
        return {p: {"status": status, "body": runs_body} for p in self.m.LISTS}

    def test_survived_when_session_and_run_listed(self):
        rows = self.m.survived({"session": "123", "run_id": "999"}, self.recon('[{"session":"123","run_id":"999"}]'))
        self.assertTrue(all(ok for _, ok in rows), rows)

    def test_lost_session_is_red(self):
        rows = self.m.survived({"session": "123", "run_id": ""}, self.recon("[]"))
        self.assertFalse(all(ok for _, ok in rows))

    def test_lost_run_is_red(self):
        rows = self.m.survived({"session": "123", "run_id": "999"}, self.recon('{"s":"123"}'))
        self.assertIn(("run 999 listed", False), rows)

    def test_endpoint_error_is_red(self):
        rows = self.m.survived({"session": "123", "run_id": ""}, self.recon("123", status=500))
        self.assertFalse(all(ok for _, ok in rows))


if __name__ == "__main__":
    unittest.main()
