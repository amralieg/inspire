import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from watcher_cover import unwatched


class WatcherCover(unittest.TestCase):
    def test_every_running_run_needs_a_watcher(self):
        self.assertEqual(unwatched(["r1", "r2", "r3"], ["r2"]), ["r1", "r3"])
        self.assertEqual(unwatched(["r1"], ["r1"]), [])
