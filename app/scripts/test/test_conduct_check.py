import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import conduct_check as C


class ConductCheck(unittest.TestCase):
    # REQ-0943: a beat and a hard-due item must land by their due time.
    def test_must_fail_a_late_beat_and_a_late_hard_due_are_flagged(self):
        events = [{"t": "2026-12-14T11:55Z", "kind": "beat"}, {"t": "2026-12-14T12:40Z", "kind": "status", "id": "REQ-800"}]
        bad = C.violations(events, [("beat", "beat", "2026-12-14T11:50Z"), ("status", "REQ-800", "2026-12-14T12:30Z")])
        self.assertEqual(len(bad), 2)

    def test_must_keep_on_time_work_passes(self):
        events = [{"t": "2026-12-14T11:45Z", "kind": "beat"}, {"t": "2026-12-14T12:20Z", "kind": "status", "id": "REQ-800"}]
        self.assertEqual(C.violations(events, [("beat", "beat", "2026-12-14T11:50Z"), ("status", "REQ-800", "2026-12-14T12:30Z")]), [])


if __name__ == "__main__":
    unittest.main()
