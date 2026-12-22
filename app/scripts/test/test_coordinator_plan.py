import datetime, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import coordinator_plan as cp

class T1282(unittest.TestCase):
    def test_beat_every_30_minutes(self):
        t = datetime.datetime(2026, 12, 15, 19, 0)
        self.assertFalse(cp.beat_due(t, t + datetime.timedelta(minutes=29)))
        self.assertTrue(cp.beat_due(t, t + datetime.timedelta(minutes=30)))

    def test_non_admin_403_is_logged_admin_is_not(self):
        log = []
        self.assertTrue(cp.non_admin_403(403, False, log))
        self.assertFalse(cp.non_admin_403(403, True, log))
        self.assertEqual(len(log), 1)

class T1288(unittest.TestCase):
    def test_idle_builders_are_merged_or_closed(self):
        bs = [{"id": "a", "idle": True, "unmerged": True, "tests_green": True}, {"id": "b", "idle": True},
              {"id": "c", "idle": True, "unmerged": True, "tests_green": False}, {"id": "d", "idle": False}]
        self.assertEqual(cp.idle_dispositions(bs), {"a": "merge", "b": "close", "c": "close"})

class T1289(unittest.TestCase):
    def test_refill_to_14(self):
        self.assertEqual(cp.refill_count(10), 4)
        self.assertEqual(cp.refill_count(14), 0)
        self.assertEqual(cp.refill_count(20), 0)

class T1292(unittest.TestCase):
    def test_land_merge_only_when_its_ci_is_green(self):
        self.assertEqual(cp.land_ready(["merge6", "merge7"], {"merge6": "green", "merge7": "running"}), ["merge6"])

class T1297(unittest.TestCase):
    def test_unfinished_ci_and_mvp_watchers_are_checked(self):
        self.assertEqual(cp.watchers_to_check({"ci1": "green", "ci2": "running"}, {"mvp1": "done", "mvp2": "failed"}), ["ci2", "mvp2"])

class T1301(unittest.TestCase):
    def test_tick_line_joins_refill_ci_and_mvp(self):
        self.assertEqual(cp.tick_line(12, {"merge6": "green"}, {"mvp": "running"}, ["merge6"]),
                         "tick: refill 2; land merge6; check mvp")


if __name__ == "__main__":
    unittest.main()
