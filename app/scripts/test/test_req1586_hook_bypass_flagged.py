import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from git_hook_bypass_check import hook_bypasses


class HookBypassFlagged(unittest.TestCase):
    def test_req1586_a_commit_with_a_hooksPath_override_is_flagged(self):
        found = hook_bypasses(["git -c core.hooksPath=/dev/null commit -m x", "git commit -m y"])
        self.assertEqual(len(found), 1)
        self.assertIn("REQ-1586", found[0])

    def test_req1586_no_verify_and_a_hooksPath_config_are_flagged(self):
        self.assertEqual(len(hook_bypasses(["git commit --no-verify -m x", "git push --no-verify", "git config core.hooksPath /dev/null"])), 3)

    def test_req1586_a_normal_commit_and_push_are_clean(self):
        self.assertEqual(hook_bypasses(["git commit -m x", "git push origin fix/REQ-1", "git -c user.name=a commit -m x"]), [])


if __name__ == "__main__":
    unittest.main()
