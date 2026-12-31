import importlib.util
import pathlib
import subprocess
import sys
import unittest

HERE = pathlib.Path(__file__).resolve().parent.parent
SPEC = importlib.util.spec_from_file_location("rc_e2e", HERE / "rc_e2e.py")
rc_e2e = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(rc_e2e)


class RcE2e(unittest.TestCase):
    def test_every_scope_row_maps_to_a_walk(self):
        rows = rc_e2e.scope_rows()
        self.assertEqual(len(rows), 31)
        self.assertEqual([r for r in rows if r not in rc_e2e.WALKS], [])
        for r in rows:
            script, extra = rc_e2e.WALKS[r]
            self.assertTrue((HERE / "live_walk" / script).is_file(), r)

    def test_plan_covers_rows_and_spreads_profiles_never_logfood(self):
        steps = rc_e2e.plan("v1.6.3-rc.4", {})
        walks = [s for s in steps if s["kind"] == "walk"]
        covered = {s["row"] for s in walks} | {r for r in rc_e2e.scope_rows() if rc_e2e.WALKS[r] == rc_e2e.FULL_E2E}
        self.assertEqual(covered - {"E2E"}, set(rc_e2e.scope_rows()))
        self.assertIn("E2E", {s["row"] for s in walks})
        self.assertEqual({s["profile"] for s in steps}, {"my-aws", "my-gcp", "my-uae"})
        self.assertEqual({s["kind"] for s in steps}, {"build", "install", "health", "walk"})

    def test_dry_run_prints_and_submits_nothing(self):
        out = subprocess.run([sys.executable, str(HERE / "rc_e2e.py"), "--tag", "v1.6.3-rc.4", "--dry-run"], capture_output=True, text=True)
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertIn("REQ-067", out.stdout)
        self.assertIn("rows covered 31/31", out.stdout)


if __name__ == "__main__":
    unittest.main()
