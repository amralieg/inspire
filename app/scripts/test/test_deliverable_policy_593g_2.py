import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import deliverable_policy as sweep

class T(unittest.TestCase):
    def test_req_593g_2(self):
        page = sweep.uc_page_with_projection({"id": "A", "name": "x", "projection": [1, 2]})
        self.assertEqual(page["projection"], [1, 2])
        self.assertEqual(page["title"], "A x")


if __name__ == "__main__":
    unittest.main()
