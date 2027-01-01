import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep


class T(unittest.TestCase):
    def test_req_0810_under_the_floor_asks_for_cleanup_and_lists_finished_folders(self):
        lines = sweep.disk_lines({"free_pct": 19, "finished": ["/w/c1", "/w/c2"]})
        self.assertEqual(lines[0], "disk 19% free, under 20%: clean up finished work")
        self.assertEqual(lines[1:], ["/w/c1: finished and clean, creator removes it", "/w/c2: finished and clean, creator removes it"])

    def test_req_0810_at_or_above_the_floor_is_silent_and_missing_disk_is_safe(self):
        self.assertEqual(sweep.disk_lines({"free_pct": 20, "finished": []}), [])
        self.assertEqual(sweep.disk_lines(None), [])
        self.assertEqual(sweep.DISK_FREE_FLOOR_PCT, 20)


if __name__ == "__main__":
    unittest.main()
