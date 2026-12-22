import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

import json, tempfile


class T(unittest.TestCase):
    def test_req_0948_main_prints_the_sweep_and_exits_1_when_a_builder_needs_an_action(self):
        path = os.path.join(tempfile.mkdtemp(), "b.json")
        json.dump([{"id": "a", "state": "DONE"}], open(path, "w"))
        self.assertEqual(sweep.main([path]), 1)
        json.dump([{"id": "a", "state": "run", "last_push": 9e12}], open(path, "w"))
        self.assertEqual(sweep.main([path]), 0)


if __name__ == "__main__":
    unittest.main()
