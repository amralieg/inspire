import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import deliverable_policy as sweep

class T(unittest.TestCase):
    def test_req_593g(self):
        self.assertEqual(sweep.uc_pages([{"id": "AI05-UC01", "name": "x"}, {"id": "B", "name": "y"}]), [{"title": "AI05-UC01 x", "uc": "AI05-UC01"}, {"title": "B y", "uc": "B"}])


if __name__ == "__main__":
    unittest.main()
