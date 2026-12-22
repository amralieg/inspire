import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import decision_policy as sweep

class T(unittest.TestCase):
    def test_req_RFA_2A(self):
        self.assertEqual(sweep.request_access_plan(True), {"shown": True, "mode": "send", "copy_sql": "advanced"})
        self.assertEqual(sweep.request_access_plan(False)["mode"], "open_form_new_tab")


if __name__ == "__main__":
    unittest.main()
