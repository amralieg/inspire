import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_0946_no_builder_is_ever_told_to_pause_or_stop(self):
        self.assertEqual(set(sweep.ACTIONS.values()) & set(sweep.NEVER), set())
        rows = sweep.sweep([{"id": "a", "state": "DONE"}, {"id": "b", "state": "BLOCKED"}, {"id": "c", "state": "x", "last_push": 0}], 5000)
        self.assertEqual(len(rows), 3)
        self.assertFalse(any(w in r for r in rows for w in sweep.NEVER))


if __name__ == "__main__":
    unittest.main()
