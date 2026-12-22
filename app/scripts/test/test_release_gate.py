import os
import subprocess
import tempfile
import unittest

GATE = os.path.join(os.path.dirname(__file__), "..", "release-gate.sh")


def run(**env):
    e = {k: v for k, v in os.environ.items() if k not in ("RELEASE_VERSION", "NEW_TAG", "INSTALL_TARGETS", "SCRATCH_APPS", "AMR_ASKS_FILE")}
    e.update(env)
    return subprocess.run(["bash", GATE], capture_output=True, text=True, env=e)


class Gate(unittest.TestCase):
    def test_second_rc_of_one_version_fails(self):
        with tempfile.TemporaryDirectory() as d:
            subprocess.run(["git", "init", "-q", d], check=True)
            r = subprocess.run(["bash", "-c", f"cd {d} && git -c user.name=t -c user.email=t@t commit -q --allow-empty -m x && git tag v9.9.9-rc.1"], capture_output=True)
            self.assertEqual(r.returncode, 0)
            bad = run(RELEASE_VERSION="9.9.9", NEW_TAG="v9.9.9-rc.2", GIT_DIR=os.path.join(d, ".git"))
            self.assertEqual(bad.returncode, 1)
            ok = run(RELEASE_VERSION="9.9.9", NEW_TAG="v9.9.9", GIT_DIR=os.path.join(d, ".git"))
            self.assertEqual(ok.returncode, 0)

    def test_install_outside_scratch_apps_fails(self):
        self.assertEqual(run(INSTALL_TARGETS="c", SCRATCH_APPS="a b").returncode, 1)
        self.assertEqual(run(INSTALL_TARGETS="a", SCRATCH_APPS="a b").returncode, 0)

    def test_amr_asks_step_without_denial_fails(self):
        with tempfile.TemporaryDirectory() as d:
            bad, ok = os.path.join(d, "bad.sh"), os.path.join(d, "ok.sh")
            open(bad, "w").write("# STEP 1\necho hi\n")
            open(ok, "w").write('# STEP 1\n# DENIED: "permission denied"\necho hi\n')
            self.assertEqual(run(AMR_ASKS_FILE=bad).returncode, 1)
            self.assertEqual(run(AMR_ASKS_FILE=ok).returncode, 0)
            self.assertEqual(run().returncode, 0)


if __name__ == "__main__":
    unittest.main()
