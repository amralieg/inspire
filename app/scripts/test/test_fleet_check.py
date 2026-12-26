import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from fleet_check import fleet_violations

GOOD_BEAT = "ETA 07:00Z from 2 rows/h; disk 60% used; burn $12/h incl builders"


def live(n):
    return [{"name": f"b{i}", "state": "WORKING", "quiet_minutes": 2} for i in range(n)]


class FleetCheck(unittest.TestCase):
    # REQ-1274 REQ-1280 REQ-1282 REQ-1288 REQ-1289 REQ-1292 REQ-1297: refill to the live target, a beat every 30 minutes with ETA, idle builders closed.
    def test_short_fleet_stale_beat_and_idle_builder_are_flagged(self):
        got = fleet_violations({"sessions": live(12) + [{"name": "x", "state": "IDLE", "quiet_minutes": 40}],
                                "minutes_since_beat": 45, "beat": "rows closed 3"})
        self.assertTrue(any(g.startswith("refill 1 slots") for g in got))
        self.assertTrue(any(g.startswith("beat overdue") for g in got))
        self.assertTrue(any("idle 40" in g for g in got))
        self.assertTrue(any(g == "beat is missing ETA" for g in got))

    def test_full_fleet_with_fresh_complete_beat_passes(self):
        self.assertEqual(fleet_violations({"sessions": live(14), "minutes_since_beat": 10, "beat": GOOD_BEAT}), [])


if __name__ == "__main__":
    unittest.main()
