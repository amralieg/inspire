import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1188(self):
        self.assertEqual(sweep.waiting_line({"id": "w", "run": "r1", "rows": ["REQ-072"]}), "w WAITING: r1, rows not walked: REQ-072")
        self.assertEqual(sweep.waiting_line({"id": "w"}), "w WAITING: unknown run, rows not walked: none")


if __name__ == "__main__":
    unittest.main()
