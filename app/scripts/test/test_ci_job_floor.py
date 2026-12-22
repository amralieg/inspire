import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from ci_job_floor import short_profiles


class CiJobFloor(unittest.TestCase):
    def test_req_1456_profile_under_four_active_jobs_flagged(self):
        self.assertEqual(short_profiles({"my-uae": 4, "my-gcp": 2, "my-aws": 0}), ["my-aws", "my-gcp"])
        self.assertEqual(short_profiles({"my-uae": 5, "my-gcp": 4}), [])


if __name__ == "__main__":
    unittest.main()
