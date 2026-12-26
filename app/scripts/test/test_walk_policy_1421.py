import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import walk_policy as sweep

class T(unittest.TestCase):
    def test_req_1421(self):
        self.assertEqual(sweep.merge_target([{"name": "a", "created_by_install": "i1"}, {"name": "b", "created_by_install": "i2"}], "i1"), ["a"])
        self.assertEqual(sweep.foreign_page_tables([{"name": "t", "owner": "p2"}, {"name": "u", "owner": "p1"}], "p1"), ["t"])


if __name__ == "__main__":
    unittest.main()
