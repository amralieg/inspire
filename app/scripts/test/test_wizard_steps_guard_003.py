import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import wizard_steps_guard as g

class T(unittest.TestCase):
    def test_req_003(self):
        self.assertEqual(g.last_step_problems([{"id": "s", "shows_choices": True, "scrollable": True}]), [])
        self.assertEqual(len(g.last_step_problems([{"id": "s"}])), 2)
        self.assertEqual(g.last_step_problems([]), ["no steps"])


if __name__ == "__main__":
    unittest.main()
