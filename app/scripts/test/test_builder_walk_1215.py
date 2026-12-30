import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep


class T(unittest.TestCase):
    def test_req_1215(self):
        self.assertEqual(sweep.continuation(["discover", "walk004b", "buildmvp"], ["discover"]), ["walk004b", "buildmvp"])

    def test_req_1215_reported_through_the_conduct_info_line(self):
        data = {"awaited": [{"id": "w", "steps": ["discover", "walk004b", "buildmvp"], "done": ["discover"]}]}
        self.assertIn("w: queued in order: walk004b, buildmvp", sweep.report(data, 0))


if __name__ == "__main__":
    unittest.main()
