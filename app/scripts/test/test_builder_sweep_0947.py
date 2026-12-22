import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_0947_one_sweep_answers_in_at_most_1kb(self):
        many = [{"id": f"builder-{i}", "state": "DONE", "last_push": 0} for i in range(200)]
        text = sweep.summary(many, 100)
        self.assertLessEqual(len(text.encode()), 1024)
        self.assertIn("more", text.splitlines()[-1])
        self.assertEqual(sweep.summary(many[:2], 100).count("\n"), 1)


if __name__ == "__main__":
    unittest.main()
