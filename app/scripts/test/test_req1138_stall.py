import json, os, sys, tempfile, time, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep
import conduct_check


class T(unittest.TestCase):
    def test_req_1138_a_builder_without_a_push_past_the_limit_is_stalled_and_resumed(self):
        now = time.time()
        b = {"id": "b1", "started": now - 4000, "last_push": now - sweep.STALL_AFTER_S - 60}
        self.assertEqual(sweep.status(b, now), "STALLED")
        self.assertEqual(sweep.action(b, now), "resume")
        self.assertEqual(sweep.status(dict(b, last_push=now - 60), now), "LIVE")

    def test_req_1138_conduct_info_reports_the_stalled_builder(self):
        now = time.time()
        with tempfile.TemporaryDirectory() as d:
            with open(os.path.join(d, "state.json"), "w") as f:
                json.dump({"builders": [{"id": "stuck1", "started": now - 5000, "last_push": now - 3000}, {"id": "ok1", "started": now - 5000, "last_push": now - 30}]}, f)
            lines = "\n".join(conduct_check.info(d)).splitlines()
        self.assertTrue([l for l in lines if "stuck1" in l and "STALLED" in l and "resume" in l])
        self.assertFalse([l for l in lines if "ok1" in l and "STALLED" in l])


if __name__ == "__main__":
    unittest.main()
