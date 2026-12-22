import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1206(self):
        self.assertEqual(sweep.unwalked([{"id": "a", "result": "pass"}, {"id": "b"}, {"id": "c", "result": "WAITING"}]), ["b", "c"])


if __name__ == "__main__":
    unittest.main()
