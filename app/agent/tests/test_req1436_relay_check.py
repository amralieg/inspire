import importlib.util
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("relay_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "relay_check.py")
rc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rc)
HEAD = subprocess.run(["git", "-C", str(ROOT), "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()[:12]


def test_must_fail_report_without_the_required_lines():
    assert rc.check("req1436", "stray AI022UC053 build left running") != []


def test_must_keep_report_with_every_required_line():
    assert rc.check("req1436", "stray build 123456 cancelled; D-33 cleanup after it ends") == []
