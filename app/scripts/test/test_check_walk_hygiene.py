import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from check_walk_hygiene import flagged, cleanup_owed, go_without_cron, waiting_without_run, blocked_on_unmerged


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


if __name__ == "__main__":
    unittest.main()
