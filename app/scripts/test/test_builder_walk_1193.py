import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1193(self):
        self.assertEqual(sweep.superseded("fix/a", "c9f1706a9"), "fix/a: superseded by c9f1706a9")
        self.assertEqual(sweep.superseded("fix/a", ""), "fix/a: live")


if __name__ == "__main__":
    unittest.main()
