import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_0927(self):
        self.assertEqual(sweep.due_line("REQ-608", "11:00Z", "11:05Z"), "REQ-608 due 11:00Z: OVERDUE")
        self.assertEqual(sweep.due_line("REQ-608", "11:00Z", "10:00Z"), "REQ-608 due 11:00Z: on time")


if __name__ == "__main__":
    unittest.main()
