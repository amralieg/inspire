import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1187(self):
        self.assertTrue(sweep.close_if_resolved({"resolved_on": "dev"}))
        self.assertFalse(sweep.close_if_resolved({"resolved_on": "dev", "product_change": True}))
        self.assertFalse(sweep.close_if_resolved({}))


if __name__ == "__main__":
    unittest.main()
