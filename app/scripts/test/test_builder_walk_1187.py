import json, os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep
import conduct_check

class T(unittest.TestCase):
    def test_req_1187(self):
        self.assertTrue(sweep.close_if_resolved({"resolved_on": "dev"}))
        self.assertFalse(sweep.close_if_resolved({"resolved_on": "dev", "product_change": True}))
        self.assertFalse(sweep.close_if_resolved({}))

    def test_req_1187_conduct_info_reports_close(self):
        reviews = [{"issue": "ISSUE-A", "resolved_on": "dev"}, {"issue": "ISSUE-B", "resolved_on": "dev", "product_change": True}]
        with tempfile.TemporaryDirectory() as d:
            with open(os.path.join(d, "state.json"), "w") as f:
                json.dump({"reviews": reviews}, f)
            lines = conduct_check.info(d)
        self.assertIn("info: close: ISSUE-A resolved on dev, no product change", lines)
        self.assertFalse([l for l in lines if "ISSUE-B" in l])


if __name__ == "__main__":
    unittest.main()
