import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import wizard_steps_guard as g

class T(unittest.TestCase):
    def test_req_002(self):
        self.assertEqual(g.split_results([{"id": "data"}, {"id": "results"}]), ["data", "results"])
        self.assertEqual(g.split_results([{"id": "data_results"}]), [])


if __name__ == "__main__":
    unittest.main()
