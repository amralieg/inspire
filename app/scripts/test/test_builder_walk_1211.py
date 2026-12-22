import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1211(self):
        self.assertEqual(sweep.rows_line([{"id": "R01", "result": "pass"}, {"id": "R02"}]), "R01 PASS; R02 WAITING")


if __name__ == "__main__":
    unittest.main()
