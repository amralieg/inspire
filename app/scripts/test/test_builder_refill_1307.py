import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1307_refill_lists_the_finished_builders_to_close(self):
        rows = [{"id": "a", "state": "DONE"}, {"id": "b", "state": "run", "last_push": 99}, {"id": "c", "state": "WAITING"}, {"id": "d", "state": "BLOCKED"}]
        self.assertEqual(sweep.finished(rows, 100), ["a", "c", "d"])


if __name__ == "__main__":
    unittest.main()
