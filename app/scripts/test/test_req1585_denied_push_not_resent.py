import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from git_denied_resend_check import resent_after_denial


class DeniedPushNotResent(unittest.TestCase):
    def test_req1585_a_denied_push_sent_again_is_flagged(self):
        log = [{"cmd": "git push origin dev", "denied": True}, {"cmd": "git push  origin dev"}]
        found = resent_after_denial(log)
        self.assertEqual(len(found), 1)
        self.assertIn("REQ-1585", found[0])

    def test_req1585_a_denied_push_followed_by_other_work_is_clean(self):
        log = [{"cmd": "git push origin dev", "denied": True}, {"cmd": "git status"}, {"cmd": "git push origin fix/REQ-1"}]
        self.assertEqual(resent_after_denial(log), [])

    def test_req1585_an_allowed_push_repeated_is_clean(self):
        log = [{"cmd": "git push origin fix/REQ-1"}, {"cmd": "git push origin fix/REQ-1"}]
        self.assertEqual(resent_after_denial(log), [])


if __name__ == "__main__":
    unittest.main()
