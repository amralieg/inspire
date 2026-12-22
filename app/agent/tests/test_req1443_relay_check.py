import importlib.util
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("relay_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "relay_check.py")
rc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rc)
HEAD = subprocess.run(["git", "-C", str(ROOT), "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()[:12]


def test_must_fail_report_without_the_required_lines():
    assert rc.check("req1443", "rebase593 re-applies the Ask-for-SELECT row") != []


def test_must_keep_report_with_every_required_line():
    assert rc.check("req1443", "rebase593 re-applies Ask-for-SELECT 1758c922f; CI run 123456; reviewed; merged") == []
