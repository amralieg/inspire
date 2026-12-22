import json, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from check_walk_hygiene import main, flagged, build_not_dev, weakened_check, unwalked_rows, viewport_gaps, stuck_runs, cleanup_owed, go_without_cron, waiting_without_run, blocked_on_unmerged


class WalkHygiene(unittest.TestCase):
    def test_blocked_on_unmerged_change(self):
        # REQ-1378: a walk BLOCKED on a change that is not on dev is flagged; one blocked on a merged change is not.
        data = {"dev_shas": ["aaa"], "walks": [{"id": "w1", "state": "BLOCKED", "blocked_on": "bbb"}, {"id": "w2", "state": "BLOCKED", "blocked_on": "aaa"}]}
        out = blocked_on_unmerged(data)
        self.assertEqual(len(out), 1)
        self.assertIn("w1", out[0])
        self.assertEqual(flagged({"walks": []}), [])

    def test_waiting_names_its_run(self):
        # REQ-1382: a WAITING walk must name the run it waits on.
        data = {"walks": [{"id": "w1", "state": "WAITING"}, {"id": "w2", "state": "WAITING", "run_id": "r1"}]}
        out = waiting_without_run(data)
        self.assertEqual(len(out), 1)
        self.assertIn("w1", out[0])

    def test_go_needs_cron_and_watchers(self):
        # REQ-1384: a GO relay is acted on only when its cron and watchers exist.
        data = {"relays": [{"id": "r1", "go_ack": True}, {"id": "r2", "go_ack": True, "cron_id": "c", "watchers": ["w"]}, {"id": "r3"}]}
        out = go_without_cron(data)
        self.assertEqual(len(out), 1)
        self.assertIn("r1", out[0])

    def test_finished_walk_owes_cleanup(self):
        # REQ-1386: a finished walk leaves nothing behind.
        data = {"walks": [{"id": "w1", "state": "PASS"}, {"id": "w2", "state": "PASS", "cleanup": "done"}, {"id": "w3", "state": "WAITING"}]}
        out = cleanup_owed(data)
        self.assertEqual(len(out), 1)
        self.assertIn("w1", out[0])

    def test_stuck_run_is_flagged(self):
        # REQ-1390: a walk run that outlives its limit must be cancelled.
        data = {"max_run_hours": 4, "runs": [{"id": "r1", "state": "RUNNING", "hours": 9}, {"id": "r2", "state": "RUNNING", "hours": 1},
                                             {"id": "r3", "state": "RUNNING", "hours": 9, "cancelled": True}]}
        out = stuck_runs(data)
        self.assertEqual(len(out), 1)
        self.assertIn("r1", out[0])

    def test_each_row_is_walked_at_both_viewports(self):
        # REQ-1391: a walk row counts only with a result at 1440x900 and 1280x800.
        data = {"walks": [{"id": "w1", "rows": {"R01": ["1440x900", "1280x800"], "R02": ["1440x900"]}}]}
        out = viewport_gaps(data)
        self.assertEqual(len(out), 1)
        self.assertIn("R02", out[0])
        self.assertIn("1280x800", out[0])

    def test_finished_walk_walked_every_requested_row(self):
        # REQ-1393: a walk that reports done has walked every row it was asked for.
        data = {"walks": [{"id": "w1", "state": "PASS", "rows_requested": ["R01", "R03"], "rows_walked": ["R01"]},
                          {"id": "w2", "state": "PASS", "rows_requested": ["R01"], "rows_walked": ["R01"]},
                          {"id": "w3", "state": "WAITING", "rows_requested": ["R01"], "rows_walked": []}]}
        out = unwalked_rows(data)
        self.assertEqual(len(out), 1)
        self.assertIn("R03", out[0])

    def test_changed_acceptance_check_needs_opus_ruling(self):
        # REQ-1398: a builder's change to an acceptance check cannot count until Opus rules it is not a weakening.
        data = {"check_changes": [{"walk": "w1", "before": "Open App link", "after": "Ready MVP"},
                                  {"walk": "w2", "before": "a", "after": "b", "opus_ruling": "not a weakening"},
                                  {"walk": "w3", "before": "a", "after": "a"}]}
        out = weakened_check(data)
        self.assertEqual(len(out), 1)
        self.assertIn("w1", out[0])

    def test_walk_installs_the_dev_head(self):
        # REQ-1409: a walk is valid only on the build installed from the current dev head.
        data = {"dev_head": "e30ea6e91ffff", "walks": [{"id": "w1", "installed_build": "e30ea6e91"}, {"id": "w2", "installed_build": "58841400"}]}
        out = build_not_dev(data)
        self.assertEqual(len(out), 1)
        self.assertIn("w2", out[0])


if __name__ == "__main__":
    unittest.main()


class HygieneGate(unittest.TestCase):
    def run_gate(self, record):
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            os.makedirs(os.path.join(d, "walks", "c1"))
            with open(os.path.join(d, "walks", "c1", "hygiene.json"), "w") as f:
                json.dump(record, f)
            return main(["--glob", os.path.join(d, "walks", "*", "hygiene.json")])

    def test_gate_fails_on_a_bad_record(self):
        self.assertEqual(self.run_gate({"walks": [{"id": "w1", "state": "WAITING"}]}), 1)

    def test_gate_passes_a_clean_record_and_no_records(self):
        self.assertEqual(self.run_gate({"walks": []}), 0)
        self.assertEqual(main(["--glob", "/nonexistent/*/hygiene.json"]), 0)
