import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep


class T(unittest.TestCase):
    def test_req_1191_brief_without_rule_is_reported(self):
        ok = {"id": "b1", "brief": "goal. " + sweep.CLEANUP_RULE}
        bad = {"id": "b2", "brief": "goal only"}
        out = sweep.report({"builders": [ok, bad]}, 0)
        self.assertIn("brief missing rule: b2", out)
        self.assertNotIn("brief missing rule: b1", out)


if __name__ == "__main__":
    unittest.main()
