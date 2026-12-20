import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from walk_assets import created_assets, new_walk_scope, track_created


class FakeWs:
    """Mocked SDK: what the App's build jobs created while the walk ran, and the deletes the walk makes."""
    def __init__(self):
        self.live = {("dashboard", "d1"), ("genie", "g1"), ("alert", "a1"), ("alert", "a2"), ("job", "11"), ("dashboard", "other"), ("job", "99")}
        w = self
        class Ns:
            def __init__(s, kind, name, conv=str): setattr(s, name, lambda i: w.live.discard((kind, conv(i))))
        self.lakeview, self.genie, self.alerts, self.jobs = Ns("dashboard", "trash"), Ns("genie", "trash_space"), Ns("alert", "delete"), Ns("job", "delete")


JOBS = [  # this walk's build job (created after t0) and another session's older one
    {"job_id": 11, "created_time": 2000, "settings": {"tags": {"dbx_inspire_ai_run_type": "implement", "dbx_inspire_ai_dashboard_id": "d1",
                                                               "dbx_inspire_ai_genie_space_id": "g1", "dbx_inspire_ai_alert_ids": "a1,a2"}}},
    {"job_id": 99, "created_time": 500, "settings": {"tags": {"dbx_inspire_ai_run_type": "implement", "dbx_inspire_ai_dashboard_id": "other"}}},
    {"job_id": 12, "created_time": 2500, "settings": {"tags": {"dbx_inspire_ai_run_type": "build"}}},
]


class WalkAssets(unittest.TestCase):
    # REQ-1534 part 2: walks left the dashboards, Genie spaces, alerts and jobs their App builds created.
    def test_only_assets_created_in_the_walk_window_are_selected(self):
        self.assertEqual(created_assets(JOBS, 1000), [("dashboard", "d1"), ("genie", "g1"), ("alert", "a1"), ("alert", "a2"), ("job", "11")])

    def test_a_walk_that_raises_midway_leaves_none_of_its_assets(self):
        ws, log = FakeWs(), []
        with self.assertRaises(RuntimeError):
            with new_walk_scope(ws, run_id="w1", log=log.append) as scope:
                try:
                    raise RuntimeError("walk died")
                finally:
                    track_created(scope, JOBS, 1000)
        self.assertEqual(ws.live, {("dashboard", "other"), ("job", "99")})


if __name__ == "__main__":
    unittest.main()
