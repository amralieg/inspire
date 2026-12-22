import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import walk_policy as sweep

class T(unittest.TestCase):
    def test_req_1387(self):
        self.assertEqual(sweep.evidence_gaps({}), ["asset hash not compared", "screenshots not viewed"])
        self.assertEqual(sweep.evidence_gaps({"asset_hash_compared": True, "pngs_viewed": True}), [])


if __name__ == "__main__":
    unittest.main()
