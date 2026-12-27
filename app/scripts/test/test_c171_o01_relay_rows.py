import json
import os
import pathlib
import subprocess
import sys
import tempfile
import unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_host_probe
import builder_sweep
import conduct_check
import walk_policy


class T(unittest.TestCase):
    def test_req_1231_dashboard_401_is_blocked_not_a_plain_red(self):
        r = walk_policy.red_reason("walk634r.mjs", 1, ["GET /workspaces 401\n"])
        self.assertIn("blocked: dashboard host needs a signed-in browser", r)
        self.assertIn("blocked: dashboard host", walk_policy.red_reason("w.mjs", 1, ["redirected to https://accounts.google.com/signin\n"]))
        self.assertEqual(walk_policy.red_reason("w.mjs", 1, ["GET /api/x 401\n"]), "walk w.mjs red rc=1")

    def test_req_1267_refused_seed_schema_names_the_discover_reseed(self):
        r = walk_policy.red_reason("fix800d.mjs", 1, ["seed schema refused\n"])
        self.assertTrue(r.endswith("fixture: seed schema refused, seed through Discover on samples data"))

    def test_req_1231_and_privilege_combine_with_privilege_fault(self):
        r = walk_policy.red_reason("w.mjs", 1, ["User does not have SELECT on Table 'c.s.t'.\n", "seed schema denied\n"])
        self.assertEqual(r.count(";"), 2)

    def test_req_0839_0840_offline_builder_is_replaced_not_resumed(self):
        b = {"id": "b1", "state": "RUNNING", "started": 0, "last_push": 1000, "host_up": False}
        self.assertEqual(builder_sweep.status(b, 1100), "OFFLINE")
        self.assertEqual(builder_sweep.action(b, 1100), "replace")
        self.assertIn("replace", builder_sweep.line(b, 1100))
        self.assertEqual(builder_sweep.status({**b, "host_up": True}, 1100), "LIVE")
        self.assertEqual(builder_sweep.status({**b, "state": "DONE"}, 1100), "DONE")

    def test_req_0839_producer_writes_host_up_and_gates_replace(self):
        with tempfile.TemporaryDirectory() as d:
            conduct_check.main(["x", "builder", d, "id=b1", "state=RUNNING", "started=0", "last_push=1000", "host_up=false"])
            row = json.loads(pathlib.Path(d, "state.json").read_text())["builders"][0]
            self.assertIs(row["host_up"], False)
            self.assertEqual(builder_sweep.action(row, 1100), "replace")
            conduct_check.main(["x", "builder", d, "id=b1", "host_up=true"])
            state = json.loads(pathlib.Path(d, "state.json").read_text())
            self.assertEqual(len(state["builders"]), 1)
            self.assertEqual(builder_sweep.status(state["builders"][0], 1100), "LIVE")
            self.assertEqual(conduct_check.state_gates({"builders": [dict(state["builders"][0], host_up=False)]}, 1100)["builder_sweep"][0].split(": ")[1][:7], "OFFLINE")

    def test_req_0839_0840_host_probe_writes_host_up_through_the_builder_command(self):
        with tempfile.TemporaryDirectory() as d:
            rows = [{"id": "b1", "host": "h1", "state": "RUNNING", "started": 0, "last_push": 1000}, {"id": "b2", "host": "h2", "state": "DONE"}]
            pathlib.Path(d, "state.json").write_text(json.dumps({"builders": rows}))
            self.assertEqual(builder_host_probe.probe(d, "false"), [("b1", False)])
            row = json.loads(pathlib.Path(d, "state.json").read_text())["builders"][0]
            self.assertIs(row["host_up"], False)
            self.assertEqual(builder_sweep.action(row, 1100), "replace")
            self.assertEqual(builder_host_probe.probe(d, "true"), [("b1", True)])
            self.assertEqual(builder_sweep.status(json.loads(pathlib.Path(d, "state.json").read_text())["builders"][0], 1100), "LIVE")

    def test_req_0839_premerge_runs_the_host_probe_on_the_conduct_state(self):
        app = pathlib.Path(__file__).resolve().parents[2]
        line = next(l for l in (app / "scripts" / "premerge-check.sh").read_text().splitlines() if "builder_host_probe.py" in l)
        with tempfile.TemporaryDirectory() as d:
            pathlib.Path(d, "state.json").write_text(json.dumps({"builders": [{"id": "b1", "host": "h1", "state": "RUNNING"}]}))
            r = subprocess.run(["bash", "-euc", line], cwd=app, capture_output=True, text=True, env=dict(os.environ, CONDUCT_STATE=d, BUILDER_PROBE_CMD="false"))
            self.assertEqual(r.returncode, 0, r.stderr)
            self.assertIn("b1 host_up=false", r.stdout)
            self.assertIs(json.loads(pathlib.Path(d, "state.json").read_text())["builders"][0]["host_up"], False)


if __name__ == "__main__":
    unittest.main()
