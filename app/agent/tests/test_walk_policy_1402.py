import os, sys, unittest
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts"))
import walk_policy as sweep

class T(unittest.TestCase):
    def test_req_1402(self):
        full = {"results": {"1440x900": "PASS", "1280x800": "PASS"}, "asset_hash_compared": True, "pngs_viewed": True}
        self.assertEqual(sweep.walk_state(full), "DONE")
        self.assertEqual(sweep.walk_state({**full, "pngs_viewed": False}), "DEV")


if __name__ == "__main__":
    unittest.main()
