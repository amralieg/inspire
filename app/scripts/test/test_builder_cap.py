import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from builder_cap import can_start


class BuilderCap(unittest.TestCase):
    def test_req_1001_builders_stay_at_six(self):
        self.assertTrue(can_start(5))
        self.assertFalse(can_start(6))


if __name__ == "__main__":
    unittest.main()
