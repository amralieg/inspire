import pathlib
import shutil
import subprocess
import sys
import tempfile
import unittest

INSTALLER = pathlib.Path(__file__).resolve().parent.parent
REAL = "DEPLOY_WAIT_MINUTES = 20"
NAMED = "test_a_deployment_that_never_finishes_fails_instead_of_saying_deployed"


def run_on_copy(old, new):
    with tempfile.TemporaryDirectory() as tmp:
        for sibling in INSTALLER.parent.iterdir():
            if sibling != INSTALLER:
                (pathlib.Path(tmp) / sibling.name).symlink_to(sibling)
        copy = pathlib.Path(tmp) / "installer"
        shutil.copytree(INSTALLER, copy, ignore=shutil.ignore_patterns("__pycache__", ".pytest_cache"))
        source = copy / "inspire_setup.py"
        text = source.read_text()
        assert old in text
        source.write_text(text.replace(old, new, 1))
        done = subprocess.run([sys.executable, "-m", "unittest", "-k", NAMED, "test_setup"],
                              cwd=copy / "test", capture_output=True, text=True, timeout=300)
        return done.returncode


class Req1262DeployWaitPlanted(unittest.TestCase):
    def test_a_shortened_deploy_wait_fails_the_real_row_test(self):
        self.assertNotEqual(run_on_copy(REAL, "DEPLOY_WAIT_MINUTES = 1"), 0)

    def test_the_unchanged_copy_passes_the_real_row_test(self):
        self.assertEqual(run_on_copy(REAL, REAL), 0)
