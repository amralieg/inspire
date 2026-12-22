import importlib.util
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("relay_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "relay_check.py")
rc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rc)
HEAD = subprocess.run(["git", "-C", str(ROOT), "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()[:12]


def test_must_fail_waiting_on_installer_without_run_branch_sha():
    assert rc.check("req1322", "walk574h WAITING on installer run <id>") == ["missing the installer run id", "missing the branch", "missing the branch sha"]


def test_must_keep_waiting_on_installer_with_run_branch_sha():
    assert rc.check("req1322", "walk574h WAITING on installer run 390580; branch scratch/c86_walk574h 3a37e9546") == []
