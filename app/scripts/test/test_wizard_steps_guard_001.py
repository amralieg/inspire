import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import wizard_steps_guard as g

class T(unittest.TestCase):
    def test_req_001(self):
        self.assertEqual(g.jammed([{"id": "a", "decisions": ["x", "y"]}, {"id": "b", "decisions": ["x"]}]), ["a"])
        self.assertEqual(g.jammed([{"id": "c"}]), [])


if __name__ == "__main__":
    unittest.main()
