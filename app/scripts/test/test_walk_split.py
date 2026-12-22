import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from walk_split import split


class WalkSplit(unittest.TestCase):
    def test_req_0983_walks_spread_across_profiles(self):
        out = split(["a", "b", "c", "d", "e"], ["my-uae", "my-gcp"])
        self.assertEqual(out, {"my-uae": ["a", "c", "e"], "my-gcp": ["b", "d"]})


if __name__ == "__main__":
    unittest.main()
