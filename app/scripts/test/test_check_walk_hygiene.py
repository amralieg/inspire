import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from check_walk_hygiene import flagged, waiting_without_run, blocked_on_unmerged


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


if __name__ == "__main__":
    unittest.main()
