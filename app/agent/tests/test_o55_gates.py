import os, sys, unittest
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts"))
import builder_sweep as sweep


class O55Gates(unittest.TestCase):
    def test_req1191_brief_without_rule_is_reported(self):
        out = sweep.report({"builders": [{"id": "b1", "brief": "goal. " + sweep.CLEANUP_RULE}, {"id": "b2", "brief": "goal only"}]}, 0)
        self.assertIn("brief missing rule: b2", out)
        self.assertNotIn("brief missing rule: b1", out)


if __name__ == "__main__":
    unittest.main()
