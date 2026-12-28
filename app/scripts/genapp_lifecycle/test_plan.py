"""REQ-800 genapp lifecycle: leftover scan + plan (pure; no Databricks)."""
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lifecycle  # noqa: E402


class LifecycleTest(unittest.TestCase):
    def test_uninstall_left_job_and_active_run_is_two_leftovers(self):
        listed = {
            "apps": [], "pipelines": [], "warehouses": [],
            "jobs": [{"job_id": 11, "name": "genapp-x-refresh"}, {"job_id": 99, "name": "other"}],
            "runs": [{"run_id": 5, "job_id": 11, "state": "RUNNING"},
                     {"run_id": 6, "job_id": 11, "state": "TERMINATED"}],
        }
        left = lifecycle.scan_leftovers("genapp-x", [11], listed)
        self.assertEqual(len(left), 2)
        self.assertEqual({(l["kind"], l["id"]) for l in left}, {("job", 11), ("run", 5)})

    def test_clean_uninstall_has_no_leftovers(self):
        empty = {k: [] for k in ("apps", "jobs", "pipelines", "warehouses", "runs")}
        self.assertEqual(lifecycle.scan_leftovers("genapp-x", [11], empty), [])

    def test_app_pipeline_warehouse_matched_by_name(self):
        listed = {"apps": [{"name": "genapp-x"}], "jobs": [], "runs": [],
                  "pipelines": [{"pipeline_id": "p1", "name": "genapp-x-dlt"}],
                  "warehouses": [{"id": "w1", "name": "genapp-x-wh"}, {"id": "w2", "name": "unrelated"}]}
        kinds = sorted(l["kind"] for l in lifecycle.scan_leftovers("genapp-x", [], listed))
        self.assertEqual(kinds, ["app", "pipeline", "warehouse"])

    def test_plan_step_order(self):
        steps = [s["step"] for s in lifecycle.plan("genapp-x", [1, 2])]
        self.assertEqual(steps, ["install", "run", "goal_checks", "vibe_add_feature",
                                 "recheck", "uninstall", "leftover_scan"])

    def test_walk_uses_injected_client(self):
        calls = []

        class C:
            def do(self, step, app, job_ids):
                calls.append(step)
                return {"ok": True}

            def list_objects(self, app, job_ids):
                return {"jobs": [{"job_id": 1, "name": "z"}], "runs": [], "apps": [],
                        "pipelines": [], "warehouses": []}

        out = lifecycle.walk("genapp-x", [1], C())
        self.assertEqual(calls, ["install", "run", "goal_checks", "vibe_add_feature", "recheck", "uninstall"])
        self.assertEqual(len(out["leftovers"]), 1)
        self.assertFalse(out["passed"])


if __name__ == "__main__":
    unittest.main()
