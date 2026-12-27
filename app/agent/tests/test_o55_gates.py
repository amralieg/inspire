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


def test_req_1313_report_lists_session_close_with_ci_and_fast_forward():
    out = sweep.report({"closes": [{"session": "c85", "ci": "green"}, {"session": "c86"}]}, 0)
    assert "close session c85: merge CI green, fast-forward at :03" in out
    assert "close session c86: merge CI unknown, fast-forward at :03" in out
