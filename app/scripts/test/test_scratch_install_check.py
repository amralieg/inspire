import os, subprocess, sys, unittest

SCRIPT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scratch_install_check.py")


def run(installed, scratch):
    return subprocess.run([sys.executable, SCRIPT, "--installed", installed, "--scratch", scratch], capture_output=True, text=True)


class ScratchInstall(unittest.TestCase):
    def test_third_app_install_fails(self):
        r = run("s1,s2,s3", "s1,s2")
        self.assertEqual(r.returncode, 1)
        self.assertIn("s3", r.stdout)

    def test_wrong_scratch_count_fails(self):
        self.assertEqual(run("s1", "s1").returncode, 1)

    def test_two_scratch_apps_pass(self):
        self.assertEqual(run("s1 s2", "s1,s2").returncode, 0)

    def test_no_install_passes(self):
        self.assertEqual(run("", "").returncode, 0)


if __name__ == "__main__":
    unittest.main()
