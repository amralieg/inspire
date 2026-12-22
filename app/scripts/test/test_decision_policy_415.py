import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import decision_policy as sweep

class T(unittest.TestCase):
    def test_req_415(self):
        cache = {}
        self.assertTrue(sweep.probe_workspace("w", lambda: True, cache))
        self.assertTrue(sweep.probe_workspace("w", lambda: False, cache))
        def boom():
            raise RuntimeError("x")
        self.assertFalse(sweep.probe_workspace("v", boom, cache))


if __name__ == "__main__":
    unittest.main()
