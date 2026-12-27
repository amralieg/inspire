import os, sys, unittest
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts"))
import builder_sweep as sweep
from coord_conduct_check import violations


class O55Gates(unittest.TestCase):
    def test_req1191_brief_without_rule_is_reported(self):
        out = sweep.report({"builders": [{"id": "b1", "brief": "goal. " + sweep.CLEANUP_RULE}, {"id": "b2", "brief": "goal only"}]}, 0)
        self.assertIn("brief missing rule: b2", out)
        self.assertNotIn("brief missing rule: b1", out)

    def test_req1203_report_lists_missing_rows(self):
        out = sweep.report({"reqs": ["REQ-1", "REQ-2"], "ledger_ids": ["REQ-1"]}, 0)
        self.assertIn("no ledger row: REQ-2", out)
        self.assertNotIn("no ledger row: REQ-1", out)

    def test_req1192_hourly_dev_merge_and_feature_target(self):
        only = lambda st: [v for v in violations(st) if "REQ-1192" in v]
        self.assertTrue(only({"last_dev_merge_age_s": 3601}))
        self.assertEqual(only({"last_dev_merge_age_s": 3600}), [])
        self.assertTrue(only({"features_done": 400, "features_target": 447}))
        self.assertEqual(only({"features_done": 447, "features_target": 447}), [])


if __name__ == "__main__":
    unittest.main()
